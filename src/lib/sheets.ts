import Papa from 'papaparse';
import {
  DATABASE_MITRA_GID,
  DEFAULT_TARGET_KUOTA,
  ELIGIBLE_GID,
  HTTP_USER_AGENT,
  KUOTA_GID,
  SPREADSHEET_ID,
} from './config';

export interface EligibleEntry {
  kecamatan: string;
  kecamatanKey: string;
  namaMitra: string;
}

export interface EligibleData {
  emailMap: Map<string, EligibleEntry>;
  eligibleCountByKecamatan: Map<string, number>;
  totalCount: number;
}

export interface KuotaItem {
  kecamatanKey: string;
  kecamatan: string;
  kuota: number;
}

export interface KuotaData {
  items: KuotaItem[];
  targetKuota: number;
}

export function normalizeKecamatanKey(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toUpperCase();
}

export function toTitleCaseKecamatan(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned || cleaned === '-') return 'Tidak Diketahui';
  return cleaned
    .toLowerCase()
    .split(' ')
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

async function fetchSheetCsv(gid: string, sheetLabel: string): Promise<string> {
  // Always use /export?format=csv&gid=... instead of gviz/tq to avoid header mangling on multi-line cells
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(SPREADSHEET_ID)}/export?format=csv&gid=${encodeURIComponent(gid)}`;
  const res = await fetch(url, {
    cache: 'no-store',
    redirect: 'follow',
    headers: { 'User-Agent': HTTP_USER_AGENT },
  });

  if (!res.ok) {
    throw new Error(
      `Gagal membaca Google Sheet "${sheetLabel}" (HTTP ${res.status}). Pastikan spreadsheet berstatus publik.`
    );
  }

  const text = await res.text();
  if (text.trimStart().startsWith('<!DOCTYPE html') || text.includes('ServiceLogin')) {
    throw new Error(
      `Google Sheet "${sheetLabel}" memerlukan login. Pastikan akses berbagi disetel ke "Siapa saja yang memiliki link".`
    );
  }

  // Strip UTF-8 BOM if present
  return text.replace(/^\uFEFF/, '');
}

export async function fetchEligibleMap(): Promise<EligibleData> {
  const csvText = await fetchSheetCsv(ELIGIBLE_GID, 'Eligible');
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const fields = parsed.meta.fields || [];
  const emailCol = fields.find((f) => f.toLowerCase() === 'email') ||
    fields.find((f) => f.toLowerCase().includes('email'));
  const kecCol = fields.find((f) => f.toLowerCase() === 'kecamatan') ||
    fields.find((f) => f.toLowerCase().includes('kecamatan'));
  const namaCol = fields.find((f) => f.toLowerCase().includes('nama'));

  if (!emailCol || !kecCol) {
    throw new Error(
      `Kolom "email" atau "Kecamatan" tidak ditemukan di sheet Eligible. Header terbaca: ${fields.join(', ')}`
    );
  }

  const emailMap = new Map<string, EligibleEntry>();
  const eligibleCountByKecamatan = new Map<string, number>();
  let totalCount = 0;

  for (const row of parsed.data) {
    const email = (row[emailCol] || '').trim().toLowerCase();
    const kecRaw = (row[kecCol] || '').trim();
    if (!email) continue;

    const kecamatanKey = normalizeKecamatanKey(kecRaw);
    const kecamatan = toTitleCaseKecamatan(kecRaw);
    const namaMitra = namaCol ? (row[namaCol] || '').trim() : '';

    if (!emailMap.has(email)) {
      totalCount += 1;
      if (kecamatanKey) {
        eligibleCountByKecamatan.set(
          kecamatanKey,
          (eligibleCountByKecamatan.get(kecamatanKey) || 0) + 1
        );
      }
    }

    emailMap.set(email, {
      kecamatan,
      kecamatanKey,
      namaMitra,
    });
  }

  return {
    emailMap,
    eligibleCountByKecamatan,
    totalCount,
  };
}

export async function fetchKuotaKecamatan(): Promise<KuotaData> {
  const csvText = await fetchSheetCsv(KUOTA_GID, 'Kuota Kecamatan');
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const fields = parsed.meta.fields || [];
  const kecCol = fields.find((f) => /kecamatan/i.test(f));
  const mitraCol = fields.find((f) => /mitra\s*2027/i.test(f));

  if (!kecCol || !mitraCol) {
    throw new Error(
      `Kolom "Kecamatan" atau "Mitra 2027" tidak ditemukan di sheet Kuota Kecamatan. Header terbaca: ${fields.join(', ')}`
    );
  }

  const items: KuotaItem[] = [];
  let sumKuota = 0;

  for (const row of parsed.data) {
    const kecRaw = (row[kecCol] || '').trim();
    if (!kecRaw) continue;
    if (/^(grand\s*total|total|jumlah)$/i.test(kecRaw)) continue;

    const kuotaStr = (row[mitraCol] || '').replace(/[^\d.-]/g, '');
    const kuota = Number.parseInt(kuotaStr, 10);
    if (!Number.isFinite(kuota)) continue;

    items.push({
      kecamatanKey: normalizeKecamatanKey(kecRaw),
      kecamatan: toTitleCaseKecamatan(kecRaw),
      kuota,
    });
    sumKuota += kuota;
  }

  return {
    items,
    targetKuota: sumKuota > 0 ? sumKuota : DEFAULT_TARGET_KUOTA,
  };
}

export async function fetchDatabaseMitraContacts(): Promise<Map<string, string>> {
  const csvText = await fetchSheetCsv(DATABASE_MITRA_GID, 'Database Mitra');
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const fields = parsed.meta.fields || [];
  const emailCol =
    fields.find((f) => f.toLowerCase() === 'email') ||
    fields.find((f) => f.toLowerCase().includes('email'));
  const contactCol =
    fields.find((f) => f.toLowerCase() === 'contact') ||
    fields.find((f) => /contact|telepon|no\.?\s*hp|whatsapp|wa/i.test(f));

  const contactMap = new Map<string, string>();
  if (!emailCol || !contactCol) {
    return contactMap;
  }

  for (const row of parsed.data) {
    const email = (row[emailCol] || '').trim().toLowerCase();
    const contact = (row[contactCol] || '').trim();
    if (!email || !contact || contact === '-') continue;
    contactMap.set(email, contact);
  }

  return contactMap;
}
