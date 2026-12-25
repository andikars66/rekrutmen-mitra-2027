import {
  CACHE_TTL_MS,
  DRIVE_FOLDER_ID,
  DRIVE_FOLDER_URL,
  SPREADSHEET_URL,
} from './config';
import { downloadDriveFile, listDriveExcelFiles } from './drive';
import { parseInvitationWorkbook, type ParsedFileResult } from './excel';
import {
  fetchDatabaseMitraContacts,
  fetchEligibleMap,
  fetchKuotaKecamatan,
  type EligibleData,
  type KuotaData,
} from './sheets';
import type {
  DashboardPayload,
  DriveFileEntry,
  KecamatanStat,
} from './types';

interface MetadataCache {
  fetchedAt: number;
  files: DriveFileEntry[];
  eligible: EligibleData;
  kuota: KuotaData;
  contacts: Map<string, string>;
}

let metadataCache: MetadataCache | null = null;
const parsedFileCache = new Map<string, ParsedFileResult>();

const INDO_MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  ags: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  des: 11,
  dec: 11,
};

function parseBatasResponSortKey(label: string): number {
  if (!label || label === '-') return Number.MAX_SAFE_INTEGER;
  const match = label.match(
    /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})(?:,\s*(\d{1,2})[.:](\d{2}))?/
  );
  if (!match) return Number.MAX_SAFE_INTEGER - 1;
  const [, day, monStr, year, hour = '23', min = '59'] = match;
  const mon = INDO_MONTHS[monStr.toLowerCase().slice(0, 3)];
  if (mon === undefined) return Number.MAX_SAFE_INTEGER - 1;
  return Date.UTC(Number(year), mon, Number(day), Number(hour), Number(min));
}

async function getMetadata(forceRefresh: boolean): Promise<MetadataCache> {
  const now = Date.now();
  if (!forceRefresh && metadataCache && now - metadataCache.fetchedAt < CACHE_TTL_MS) {
    return metadataCache;
  }

  const [files, eligible, kuota, contacts] = await Promise.all([
    listDriveExcelFiles(DRIVE_FOLDER_ID),
    fetchEligibleMap(),
    fetchKuotaKecamatan(),
    fetchDatabaseMitraContacts().catch(() => new Map<string, string>()),
  ]);

  if (files.length === 0) {
    throw new Error(
      'Tidak ditemukan file Excel (.xlsx/.xls) di folder Google Drive sumber.'
    );
  }

  if (forceRefresh) {
    parsedFileCache.clear();
  }

  metadataCache = {
    fetchedAt: now,
    files,
    eligible,
    kuota,
    contacts,
  };
  return metadataCache;
}

async function getParsedFile(
  file: DriveFileEntry,
  eligible: EligibleData,
  contacts: Map<string, string>,
  forceRefresh: boolean
): Promise<ParsedFileResult> {
  if (!forceRefresh) {
    const cached = parsedFileCache.get(file.id);
    if (cached) return cached;
  }

  const { buffer, lastModifiedIso } = await downloadDriveFile(file.id);
  const parsed = parseInvitationWorkbook(
    buffer,
    file,
    lastModifiedIso,
    eligible.emailMap,
    contacts
  );
  parsedFileCache.set(file.id, parsed);
  return parsed;
}

export async function getDashboardData(options?: {
  forceRefresh?: boolean;
}): Promise<DashboardPayload> {
  const forceRefresh = Boolean(options?.forceRefresh);

  const { files, eligible, kuota, contacts } = await getMetadata(forceRefresh);

  const latestFile = files[0];
  const isLatestSnapshot = true;

  // Always download & parse only the latest Excel file from Drive
  const activeParsed = await getParsedFile(
    latestFile,
    eligible,
    contacts,
    forceRefresh
  );
  const activeSummary = activeParsed.summary;

  // Build per-kecamatan statistics anchored on Kuota Kecamatan (12 kecamatans)
  const statMap = new Map<string, KecamatanStat>();
  for (const item of kuota.items) {
    statMap.set(item.kecamatanKey, {
      kecamatanKey: item.kecamatanKey,
      kecamatan: item.kecamatan,
      kuota: item.kuota,
      terkirim: 0,
      diterima: 0,
      menunggu: 0,
      ditolak: 0,
      lainnya: 0,
      dibatalkan: 0,
      sisaTarget: item.kuota,
      belumTerkirim: item.kuota,
      eligibleCount: eligible.eligibleCountByKecamatan.get(item.kecamatanKey) || 0,
      persenDiterima: 0,
      persenTerkirim: 0,
    });
  }

  const ensureStat = (key: string, label: string): KecamatanStat => {
    let existing = statMap.get(key);
    if (!existing) {
      existing = {
        kecamatanKey: key,
        kecamatan: label,
        kuota: 0,
        terkirim: 0,
        diterima: 0,
        menunggu: 0,
        ditolak: 0,
        lainnya: 0,
        dibatalkan: 0,
        sisaTarget: 0,
        belumTerkirim: 0,
        eligibleCount: eligible.eligibleCountByKecamatan.get(key) || 0,
        persenDiterima: 0,
        persenTerkirim: 0,
      };
      statMap.set(key, existing);
    }
    return existing;
  };

  for (const rec of activeParsed.records) {
    const stat = ensureStat(rec.kecamatanKey, rec.kecamatan);
    stat.terkirim += 1;
    if (rec.statusCategory === 'diterima') stat.diterima += 1;
    else if (rec.statusCategory === 'menunggu') stat.menunggu += 1;
    else if (rec.statusCategory === 'ditolak') stat.ditolak += 1;
    else stat.lainnya += 1;
  }

  for (const rec of activeParsed.cancelledRecords) {
    const stat = ensureStat(rec.kecamatanKey, rec.kecamatan);
    stat.dibatalkan += 1;
  }

  const kecamatanStats = Array.from(statMap.values())
    .map((stat) => {
      const sisaTarget = Math.max(0, stat.kuota - stat.diterima);
      const belumTerkirim = Math.max(0, stat.kuota - stat.terkirim);
      const persenDiterima =
        stat.kuota > 0
          ? Number(((stat.diterima / stat.kuota) * 100).toFixed(1))
          : 0;
      const persenTerkirim =
        stat.kuota > 0
          ? Number(((stat.terkirim / stat.kuota) * 100).toFixed(1))
          : 0;
      return {
        ...stat,
        sisaTarget,
        belumTerkirim,
        persenDiterima,
        persenTerkirim,
      };
    })
    .sort((a, b) => a.kecamatan.localeCompare(b.kecamatan, 'id-ID'));

  const kecamatans = kecamatanStats.map((k) => k.kecamatan);

  const batasSet = new Set<string>();
  for (const rec of [...activeParsed.records, ...activeParsed.cancelledRecords]) {
    if (rec.batasRespon && rec.batasRespon !== '-') {
      batasSet.add(rec.batasRespon);
    }
  }
  const batasResponList = Array.from(batasSet).sort(
    (a, b) => parseBatasResponSortKey(a) - parseBatasResponSortKey(b)
  );

  return {
    targetKuota: kuota.targetKuota,
    isLatestSnapshot,
    selectedFileId: activeSummary.fileId,
    activeSnapshot: activeSummary,
    summary: activeSummary,
    kecamatanStats,
    history: [],
    records: activeParsed.records,
    cancelledRecords: activeParsed.cancelledRecords,
    filterOptions: {
      kecamatans,
      batasResponList,
    },
    meta: {
      namaSatker: activeParsed.namaSatker,
      driveFolderUrl: DRIVE_FOLDER_URL,
      spreadsheetUrl: SPREADSHEET_URL,
      fetchedAtIso: new Date().toISOString(),
      totalDriveFiles: files.length,
      eligibleTotalCount: eligible.totalCount,
    },
  };
}
