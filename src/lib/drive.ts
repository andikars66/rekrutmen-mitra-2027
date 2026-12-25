import { HTTP_USER_AGENT } from './config';
import type { DriveFileEntry } from './types';

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    );
}

function extractTimestampFromFilename(filename: string): number | null {
  const msMatch = filename.match(/(\d{13})(?=\.[^.]+$)/);
  if (msMatch) {
    const val = Number(msMatch[1]);
    if (Number.isFinite(val) && val > 1_000_000_000_000) return val;
  }
  const secMatch = filename.match(/(\d{10})(?=\.[^.]+$)/);
  if (secMatch) {
    const val = Number(secMatch[1]) * 1000;
    if (Number.isFinite(val) && val > 1_000_000_000_000) return val;
  }
  return null;
}

async function fetchFileLastModifiedMs(fileId: string): Promise<number> {
  try {
    const url = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
    const res = await fetch(url, {
      method: 'HEAD',
      cache: 'no-store',
      redirect: 'follow',
      headers: { 'User-Agent': HTTP_USER_AGENT },
    });
    const lastMod = res.headers.get('last-modified');
    if (lastMod) {
      const parsed = Date.parse(lastMod);
      if (Number.isFinite(parsed)) return parsed;
    }
  } catch {
    // Fallback below
  }
  return 0;
}

export async function listDriveExcelFiles(
  folderId: string
): Promise<DriveFileEntry[]> {
  const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`;
  const res = await fetch(url, {
    cache: 'no-store',
    headers: { 'User-Agent': HTTP_USER_AGENT },
  });

  if (!res.ok) {
    throw new Error(
      `Gagal membaca folder Google Drive (HTTP ${res.status}). Pastikan folder berstatus publik ("Anyone with the link").`
    );
  }

  const html = await res.text();
  if (
    html.includes('accounts.google.com/ServiceLogin') ||
    !html.includes('flip-entry')
  ) {
    if (html.includes('flip-entries')) {
      return [];
    }
    throw new Error(
      'Folder Google Drive tidak dapat diakses atau tidak menampilkan daftar file. Pastikan izin berbagi adalah "Siapa saja yang memiliki link".'
    );
  }

  const entries: DriveFileEntry[] = [];
  const entryRegex =
    /<div class="flip-entry" id="entry-([a-zA-Z0-9_-]+)"[\s\S]*?<div class="flip-entry-title">([^<]+)<\/div>[\s\S]*?(?:<div class="flip-entry-last-modified"><div>([^<]*)<\/div><\/div>)?/g;

  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(html)) !== null) {
    const id = match[1];
    const name = decodeHtmlEntities(match[2].trim());
    const lastModifiedLabel = decodeHtmlEntities((match[3] || '').trim());

    if (!/\.(xlsx|xls)$/i.test(name)) continue;

    const ts = extractTimestampFromFilename(name) ?? 0;
    entries.push({
      id,
      name,
      timestampMs: ts,
      lastModifiedLabel,
      viewUrl: `https://drive.google.com/file/d/${id}/view`,
    });
  }

  // Fallback HEAD request for files without numeric epoch in filename
  const missingTs = entries.filter((e) => e.timestampMs === 0);
  if (missingTs.length > 0) {
    await Promise.all(
      missingTs.map(async (entry) => {
        entry.timestampMs = await fetchFileLastModifiedMs(entry.id);
      })
    );
  }

  // Deduplicate by id if any
  const seen = new Set<string>();
  const unique = entries.filter((e) => {
    if (seen.has(e.id)) return false;
    seen.add(e.id);
    return true;
  });

  unique.sort((a, b) => {
    if (b.timestampMs !== a.timestampMs) return b.timestampMs - a.timestampMs;
    return b.name.localeCompare(a.name);
  });

  return unique;
}

export async function downloadDriveFile(
  fileId: string
): Promise<{ buffer: Buffer; lastModifiedIso: string | null }> {
  const url = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`;
  const res = await fetch(url, {
    cache: 'no-store',
    redirect: 'follow',
    headers: { 'User-Agent': HTTP_USER_AGENT },
  });

  if (!res.ok) {
    throw new Error(
      `Gagal mengunduh file Excel dari Google Drive (ID: ${fileId}, HTTP ${res.status}).`
    );
  }

  const arrayBuffer = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.length < 4) {
    throw new Error(`File Excel (ID: ${fileId}) kosong atau rusak.`);
  }

  // Validate XLSX (ZIP magic bytes: PK\x03\x04) or XLS (OLE magic bytes: D0 CF 11 E0)
  const isZip =
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;
  const isOle =
    buffer[0] === 0xd0 &&
    buffer[1] === 0xcf &&
    buffer[2] === 0x11 &&
    buffer[3] === 0xe0;

  if (!isZip && !isOle) {
    throw new Error(
      `Respons Google Drive untuk file (ID: ${fileId}) bukan file Excel yang valid. Pastikan file dapat diunduh publik.`
    );
  }

  const lastModHeader = res.headers.get('last-modified');
  let lastModifiedIso: string | null = null;
  if (lastModHeader) {
    const parsed = Date.parse(lastModHeader);
    if (Number.isFinite(parsed)) {
      lastModifiedIso = new Date(parsed).toISOString();
    }
  }

  return { buffer, lastModifiedIso };
}
