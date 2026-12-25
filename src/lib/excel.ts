import * as XLSX from 'xlsx';
import { formatWhatsAppDisplay, normalizeWhatsAppPhone } from './phone';
import type { EligibleEntry } from './sheets';
import { normalizeKecamatanKey, toTitleCaseKecamatan } from './sheets';
import type {
  DriveFileEntry,
  MitraRecord,
  SnapshotSummary,
  StatusCategory,
} from './types';

export interface ParsedFileResult {
  summary: SnapshotSummary;
  records: MitraRecord[];
  cancelledRecords: MitraRecord[];
  namaSatker: string;
}

function cellToString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

export function parseWaktuEksporWita(raw: string): string | null {
  const cleaned = raw.trim();
  // Format: "25/12/2026, 11.54.23" or "25/12/2026 11:54:23"
  const match = cleaned.match(
    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})[,\s]+(\d{1,2})[.:](\d{2})(?:[.:](\d{2}))?/
  );
  if (!match) return null;

  const [, day, month, year, hour, minute, second = '00'] = match;
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${hour.padStart(2, '0')}:${minute.padStart(2, '0')}:${second.padStart(2, '0')}+08:00`;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  return new Date(parsed).toISOString();
}

export function formatWitaDisplay(isoOrMs: string | number): string {
  const date = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs);
  if (Number.isNaN(date.getTime())) return '-';

  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
    .format(date)
    .replace(/\./g, ':');

  return `${formatted} WITA`;
}

export function classifyStatus(raw: string): StatusCategory {
  const upper = raw.trim().toUpperCase();
  if (!upper) return 'lainnya';
  if (upper.includes('DIBATALKAN') || upper.includes('BATAL')) {
    return 'dibatalkan';
  }
  if (upper.includes('DITERIMA') || upper.includes('LOLOS')) {
    return 'diterima';
  }
  if (upper.includes('MENUNGGU') || upper.includes('PENDING')) {
    return 'menunggu';
  }
  if (
    upper.includes('DITOLAK') ||
    upper.includes('TOLAK') ||
    upper.includes('KADALUARSA') ||
    upper.includes('EXPIRED') ||
    upper.includes('TIDAK MERESPON')
  ) {
    return 'ditolak';
  }
  return 'lainnya';
}

function findColumnIndex(headers: string[], patterns: RegExp[]): number {
  for (const pattern of patterns) {
    const idx = headers.findIndex((h) => pattern.test(h));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseInvitationWorkbook(
  buffer: Buffer,
  file: DriveFileEntry,
  lastModifiedIso: string | null,
  eligibleMap: Map<string, EligibleEntry>,
  contactMap?: Map<string, string>
): ParsedFileResult {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error(`File Excel "${file.name}" tidak memiliki sheet.`);
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  // Dynamically locate header row containing both Email and Status Undangan
  let headerRowIdx = -1;
  const maxScan = Math.min(25, rows.length);
  for (let i = 0; i < maxScan; i += 1) {
    const rowStrings = (rows[i] || []).map((c) => cellToString(c).toLowerCase());
    const hasEmail = rowStrings.some((s) => s.includes('email'));
    const hasStatus = rowStrings.some(
      (s) => s.includes('status undangan') || s === 'status'
    );
    if (hasEmail && hasStatus) {
      headerRowIdx = i;
      break;
    }
  }

  if (headerRowIdx === -1) {
    throw new Error(
      `Header tabel (Email & Status Undangan) tidak ditemukan dalam file "${file.name}".`
    );
  }

  // Extract metadata before header row
  let namaSatker = '[5202] BPS Kabupaten Lombok Tengah';
  let waktuEksporRaw = '';
  for (let i = 0; i < headerRowIdx; i += 1) {
    const r = rows[i] || [];
    const label = cellToString(r[0]).toLowerCase();
    const value = cellToString(r[1]);
    if (label.includes('nama satker') && value) {
      namaSatker = value;
    } else if (label.includes('waktu ekspor') && value) {
      waktuEksporRaw = value;
    }
  }

  const headers = (rows[headerRowIdx] || []).map((h) => cellToString(h));
  const colNo = findColumnIndex(headers, [/^no\.?$/i]);
  const colId = findColumnIndex(headers, [/id\s*undangan/i]);
  const colNama = findColumnIndex(headers, [/nama\s*lengkap/i, /^nama/i]);
  const colEmail = findColumnIndex(headers, [/^email$/i, /email/i]);
  const colTelepon = findColumnIndex(headers, [/telepon/i, /no\.?\s*hp/i]);
  const colJk = findColumnIndex(headers, [/jenis\s*kelamin/i]);
  const colKec = findColumnIndex(headers, [/^kecamatan$/i, /kecamatan/i]);
  const colDesa = findColumnIndex(headers, [/desa/i, /kelurahan/i]);
  const colFormasi = findColumnIndex(headers, [/formasi/i, /posisi/i]);
  const colStatus = findColumnIndex(headers, [/status\s*undangan/i, /status/i]);
  const colBatas = findColumnIndex(headers, [/batas\s*respon/i]);
  const colKeputusan = findColumnIndex(headers, [/waktu\s*keputusan/i]);
  const colKeterangan = findColumnIndex(headers, [/keterangan/i, /alasan/i]);

  const records: MitraRecord[] = [];
  const cancelledRecords: MitraRecord[] = [];

  let diterima = 0;
  let menunggu = 0;
  let ditolak = 0;
  let lainnya = 0;
  let unmatchedKecamatanCount = 0;
  let enrichedFromEligibleCount = 0;

  for (let i = headerRowIdx + 1; i < rows.length; i += 1) {
    const r = rows[i] || [];
    const hasContent = r.some((cell) => cellToString(cell) !== '');
    if (!hasContent) continue;

    const email = colEmail !== -1 ? cellToString(r[colEmail]) : '';
    const namaLengkap = colNama !== -1 ? cellToString(r[colNama]) : '';
    if (!email && !namaLengkap) continue;

    const normalizedEmail = email.toLowerCase();
    const excelKecRaw = colKec !== -1 ? cellToString(r[colKec]) : '';
    const eligibleMatch = eligibleMap.get(normalizedEmail);

    let kecamatan = 'Tidak Diketahui';
    let kecamatanKey = 'TIDAK DIKETAHUI';
    let kecamatanSource: 'eligible' | 'excel' | 'unknown' = 'unknown';

    if (eligibleMatch && eligibleMatch.kecamatanKey) {
      kecamatan = eligibleMatch.kecamatan;
      kecamatanKey = eligibleMatch.kecamatanKey;
      kecamatanSource = 'eligible';
      if (!excelKecRaw || excelKecRaw === '-') {
        enrichedFromEligibleCount += 1;
      }
    } else if (excelKecRaw && excelKecRaw !== '-') {
      kecamatan = toTitleCaseKecamatan(excelKecRaw);
      kecamatanKey = normalizeKecamatanKey(excelKecRaw);
      kecamatanSource = 'excel';
      unmatchedKecamatanCount += 1;
    } else {
      unmatchedKecamatanCount += 1;
    }

    const statusRaw = colStatus !== -1 ? cellToString(r[colStatus]) : '';
    const statusCategory = classifyStatus(statusRaw);
    const noStr = colNo !== -1 ? cellToString(r[colNo]) : '';
    const parsedNo = Number.parseInt(noStr, 10);

    const excelPhoneRaw = colTelepon !== -1 ? cellToString(r[colTelepon]) : '';
    const rawPhone =
      excelPhoneRaw && excelPhoneRaw !== '-'
        ? excelPhoneRaw
        : contactMap?.get(normalizedEmail) || '';
    const waPhone = normalizeWhatsAppPhone(rawPhone);
    const noTelepon = formatWhatsAppDisplay(waPhone, rawPhone);

    const record: MitraRecord = {
      no: Number.isFinite(parsedNo) ? parsedNo : records.length + cancelledRecords.length + 1,
      idUndangan: colId !== -1 ? cellToString(r[colId]) : '',
      namaLengkap,
      email,
      noTelepon,
      waPhone,
      jenisKelamin: colJk !== -1 ? cellToString(r[colJk]) : '-',
      kecamatan,
      kecamatanKey,
      kecamatanSource,
      desaKelurahan: colDesa !== -1 ? cellToString(r[colDesa]) : '-',
      formasiPosisi: colFormasi !== -1 ? cellToString(r[colFormasi]) : '-',
      statusRaw: statusRaw || '-',
      statusCategory,
      batasRespon: colBatas !== -1 ? cellToString(r[colBatas]) : '-',
      waktuKeputusan: colKeputusan !== -1 ? cellToString(r[colKeputusan]) : '-',
      keteranganAlasan: colKeterangan !== -1 ? cellToString(r[colKeterangan]) : '-',
    };

    if (statusCategory === 'dibatalkan') {
      cancelledRecords.push(record);
    } else {
      records.push(record);
      if (statusCategory === 'diterima') diterima += 1;
      else if (statusCategory === 'menunggu') menunggu += 1;
      else if (statusCategory === 'ditolak') ditolak += 1;
      else lainnya += 1;
    }
  }

  // Re-determine update timestamp: Excel Waktu Ekspor -> filename epoch -> HTTP Last-Modified
  const parsedEksporIso = waktuEksporRaw
    ? parseWaktuEksporWita(waktuEksporRaw)
    : null;
  const updatedAtIso =
    parsedEksporIso ||
    (file.timestampMs > 0 ? new Date(file.timestampMs).toISOString() : null) ||
    lastModifiedIso ||
    new Date().toISOString();

  const summary: SnapshotSummary = {
    fileId: file.id,
    fileName: file.name,
    waktuEksporRaw: waktuEksporRaw || '-',
    updatedAtIso,
    updatedAtDisplay: formatWitaDisplay(updatedAtIso),
    totalRowsRaw: records.length + cancelledRecords.length,
    undanganTerkirim: records.length,
    diterima,
    menunggu,
    ditolak,
    lainnya,
    dibatalkanSatker: cancelledRecords.length,
    unmatchedKecamatanCount,
    enrichedFromEligibleCount,
  };

  return {
    summary,
    records,
    cancelledRecords,
    namaSatker,
  };
}
