export type StatusCategory =
  | 'diterima'
  | 'menunggu'
  | 'ditolak'
  | 'dibatalkan'
  | 'lainnya';

export interface DriveFileEntry {
  id: string;
  name: string;
  timestampMs: number;
  lastModifiedLabel: string;
  viewUrl: string;
}

export interface MitraRecord {
  no: number;
  idUndangan: string;
  namaLengkap: string;
  email: string;
  noTelepon: string;
  waPhone: string | null;
  jenisKelamin: string;
  kecamatan: string;
  kecamatanKey: string;
  kecamatanSource: 'eligible' | 'excel' | 'unknown';
  desaKelurahan: string;
  formasiPosisi: string;
  statusRaw: string;
  statusCategory: StatusCategory;
  batasRespon: string;
  waktuKeputusan: string;
  keteranganAlasan: string;
}

export interface KecamatanStat {
  kecamatanKey: string;
  kecamatan: string;
  kuota: number;
  terkirim: number;
  diterima: number;
  menunggu: number;
  ditolak: number;
  lainnya: number;
  dibatalkan: number;
  sisaTarget: number;
  belumTerkirim: number;
  eligibleCount: number;
  persenDiterima: number;
  persenTerkirim: number;
}

export interface SnapshotDelta {
  terkirim: number;
  diterima: number;
  menunggu: number;
  ditolak: number;
}

export interface SnapshotSummary {
  fileId: string;
  fileName: string;
  waktuEksporRaw: string;
  updatedAtIso: string;
  updatedAtDisplay: string;
  totalRowsRaw: number;
  undanganTerkirim: number;
  diterima: number;
  menunggu: number;
  ditolak: number;
  lainnya: number;
  dibatalkanSatker: number;
  unmatchedKecamatanCount: number;
  enrichedFromEligibleCount: number;
  delta?: SnapshotDelta;
}

export interface DashboardPayload {
  targetKuota: number;
  isLatestSnapshot: boolean;
  selectedFileId: string;
  activeSnapshot: SnapshotSummary;
  summary: SnapshotSummary;
  kecamatanStats: KecamatanStat[];
  history: SnapshotSummary[];
  records: MitraRecord[];
  cancelledRecords: MitraRecord[];
  filterOptions: {
    kecamatans: string[];
    batasResponList: string[];
  };
  meta: {
    namaSatker: string;
    driveFolderUrl: string;
    spreadsheetUrl: string;
    fetchedAtIso: string;
    totalDriveFiles: number;
    eligibleTotalCount: number;
  };
}
