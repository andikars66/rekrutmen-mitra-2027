export const DRIVE_FOLDER_ID =
  process.env.DRIVE_FOLDER_ID || '1wrAyE5-y2eWrwL97mq2FaJFQ3pDdYqb2';

export const SPREADSHEET_ID =
  process.env.SPREADSHEET_ID || '1JdsQpqXIpyNSqn8alsxJkigPP0rmBTcNasuFkWhpUZQ';

export const ELIGIBLE_GID = process.env.ELIGIBLE_GID || '978276860';
export const KUOTA_GID = process.env.KUOTA_GID || '1157197059';
export const DATABASE_MITRA_GID = process.env.DATABASE_MITRA_GID || '0';

export const DEFAULT_TARGET_KUOTA = 465;
export const CACHE_TTL_MS = 60_000;
export const MAX_HISTORY_FILES = 15;

export const DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_FOLDER_ID}`;
export const SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit`;
export const ELIGIBLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit?gid=${ELIGIBLE_GID}#gid=${ELIGIBLE_GID}`;
export const KUOTA_SHEET_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit?gid=${KUOTA_GID}#gid=${KUOTA_GID}`;

export const HTTP_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
