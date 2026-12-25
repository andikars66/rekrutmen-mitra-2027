'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Info,
  MessageCircle,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { buildWhatsAppUrl, normalizeWhatsAppPhone } from '@/lib/phone';
import type { MitraRecord } from '@/lib/types';

interface MitraTableSectionProps {
  records: MitraRecord[];
  cancelledRecords: MitraRecord[];
  kecamatans: string[];
  batasResponList: string[];
  selectedKecamatan: string;
  selectedStatus: string;
  onChangeKecamatan: (value: string) => void;
  onChangeStatus: (value: string) => void;
}

type SortKey =
  | 'no'
  | 'namaLengkap'
  | 'kecamatan'
  | 'statusRaw'
  | 'batasRespon'
  | 'waktuKeputusan';

function StatusBadge({ record }: { record: MitraRecord }) {
  const styles = {
    diterima:
      'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
    menunggu:
      'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/25',
    ditolak: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
    dibatalkan:
      'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/20',
    lainnya: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20',
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${styles[record.statusCategory]}`}
    >
      {record.statusRaw}
    </span>
  );
}

function buildWhatsAppReminderMessage(
  record: Pick<
    MitraRecord,
    'namaLengkap' | 'kecamatan' | 'email' | 'batasRespon'
  >
): string {
  const cleanedBatas = String(record.batasRespon || '').trim();
  const batasWaktu =
    cleanedBatas && cleanedBatas !== '-'
      ? cleanedBatas
      : 'sesuai yang tertera pada undangan';

  const cleanedNama = String(record.namaLengkap || '').trim();
  const nama = cleanedNama && cleanedNama !== '-' ? cleanedNama : '';

  const cleanedKecamatan = String(record.kecamatan || '').trim();
  const hasValidKecamatan =
    Boolean(cleanedKecamatan) &&
    cleanedKecamatan !== '-' &&
    cleanedKecamatan.toLowerCase() !== 'tidak diketahui';
  const kecamatanLabel = hasValidKecamatan
    ? /^kec(\.|amatan)\b/i.test(cleanedKecamatan)
      ? cleanedKecamatan
      : `Kecamatan ${cleanedKecamatan}`
    : '';

  let greeting = 'Assalamualaikum';
  if (nama && kecamatanLabel) {
    greeting = `Assalamualaikum, ${nama} (${kecamatanLabel})`;
  } else if (nama) {
    greeting = `Assalamualaikum, ${nama}`;
  } else if (kecamatanLabel) {
    greeting = `Assalamualaikum (${kecamatanLabel})`;
  }

  const cleanedEmail = String(record.email || '').trim();
  const loginEmailText =
    cleanedEmail && cleanedEmail !== '-'
      ? `login menggunakan email ${cleanedEmail}`
      : 'login menggunakan email yang terdaftar';

  return `${greeting}

Kami informasikan bahwa Anda terpilih sebagai calon mitra statistik BPS Kabupaten Lombok Tengah untuk tahun 2027 dan diundang masuk ke database mitra 2027.

Mohon segera melakukan terima undangan di laman sobat.bps.go.id (versi baru dari mitra.bps.go.id) dengan ${loginEmailText}. Notifikasi undangan juga sudah dikirim ke email Anda sesuai yang terdaftar di website mitra — silakan cek email masuk/spam. Batas waktu penerimaan undangan adalah ${batasWaktu}.

Panduan penerimaan undangan:
•  Video: https://s.bps.go.id/Panduan-SOBAT2027
•  PDF: https://s.bps.go.id/Buku-TerimaUndangan-SOBAT2027

Terima kasih`;
}

function csvEscape(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function MitraTableSection({
  records,
  cancelledRecords,
  kecamatans,
  batasResponList,
  selectedKecamatan,
  selectedStatus,
  onChangeKecamatan,
  onChangeStatus,
}: MitraTableSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBatas, setSelectedBatas] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('no');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyReminder = async (rowKey: string, record: MitraRecord) => {
    const message = buildWhatsAppReminderMessage(record);
    try {
      await navigator.clipboard.writeText(message);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = message;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(rowKey);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === rowKey ? null : prev));
    }, 2000);
  };

  // Reset pagination whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedKecamatan, selectedStatus, selectedBatas, pageSize, records]);

  // Status counts from active records
  const statusCounts = useMemo(() => {
    let diterima = 0;
    let menunggu = 0;
    let ditolak = 0;
    let lainnya = 0;
    for (const r of records) {
      if (r.statusCategory === 'diterima') diterima += 1;
      else if (r.statusCategory === 'menunggu') menunggu += 1;
      else if (r.statusCategory === 'ditolak') ditolak += 1;
      else lainnya += 1;
    }
    return {
      all: records.length,
      diterima,
      menunggu,
      ditolak,
      lainnya,
      dibatalkan: cancelledRecords.length,
    };
  }, [records, cancelledRecords]);

  // Kecamatan counts from active records (or cancelled if viewing cancelled tab)
  const kecCounts = useMemo(() => {
    const map = new Map<string, number>();
    const source = selectedStatus === 'dibatalkan' ? cancelledRecords : records;
    for (const r of source) {
      map.set(r.kecamatan, (map.get(r.kecamatan) || 0) + 1);
    }
    return map;
  }, [records, cancelledRecords, selectedStatus]);

  const filteredRecords = useMemo(() => {
    const base = selectedStatus === 'dibatalkan' ? cancelledRecords : records;
    const q = searchQuery.trim().toLowerCase();

    const filtered = base.filter((rec) => {
      if (selectedStatus !== 'all' && selectedStatus !== 'dibatalkan') {
        if (rec.statusCategory !== selectedStatus) return false;
      }
      if (selectedKecamatan && rec.kecamatan !== selectedKecamatan) {
        return false;
      }
      if (selectedBatas && rec.batasRespon !== selectedBatas) {
        return false;
      }
      if (q) {
        const hay = `${rec.namaLengkap} ${rec.email} ${rec.idUndangan} ${rec.kecamatan} ${rec.desaKelurahan} ${rec.noTelepon}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'no') {
        cmp = a.no - b.no;
      } else {
        cmp = String(a[sortKey] || '').localeCompare(
          String(b[sortKey] || ''),
          'id-ID'
        );
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return filtered;
  }, [
    records,
    cancelledRecords,
    selectedStatus,
    selectedKecamatan,
    selectedBatas,
    searchQuery,
    sortKey,
    sortDir,
  ]);

  const totalPages =
    pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = useMemo(() => {
    if (pageSize === 0) return filteredRecords;
    const start = (safePage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, safePage, pageSize]);

  const hasActiveFilter = Boolean(
    searchQuery.trim() ||
      selectedKecamatan ||
      selectedBatas ||
      selectedStatus !== 'all'
  );

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedBatas('');
    onChangeKecamatan('');
    onChangeStatus('all');
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'No',
      'ID Undangan',
      'Nama Lengkap',
      'Email',
      'No. Telepon',
      'Jenis Kelamin',
      'Kecamatan (Eligible)',
      'Sumber Kecamatan',
      'Desa/Kelurahan',
      'Formasi Posisi',
      'Status Undangan',
      'Batas Respon',
      'Waktu Keputusan',
      'Keterangan/Alasan',
    ];
    const lines = [headers.map(csvEscape).join(',')];
    for (const r of filteredRecords) {
      lines.push(
        [
          r.no,
          r.idUndangan,
          r.namaLengkap,
          r.email,
          r.noTelepon,
          r.jenisKelamin,
          r.kecamatan,
          r.kecamatanSource,
          r.desaKelurahan,
          r.formasiPosisi,
          r.statusRaw,
          r.batasRespon,
          r.waktuKeputusan,
          r.keteranganAlasan,
        ]
          .map(csvEscape)
          .join(',')
      );
    }
    // Prepend UTF-8 BOM so Microsoft Excel opens Indonesian characters cleanly
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const tag = selectedKecamatan
      ? `_${selectedKecamatan.replace(/\s+/g, '_')}`
      : '';
    const statusTag = selectedStatus !== 'all' ? `_${selectedStatus}` : '';
    link.download = `Mitra_2027_Loteng${tag}${statusTag}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const rangeStart =
    filteredRecords.length === 0 ? 0 : (safePage - 1) * (pageSize || filteredRecords.length) + 1;
  const rangeEnd =
    pageSize === 0
      ? filteredRecords.length
      : Math.min(safePage * pageSize, filteredRecords.length);

  const statusTabs = [
    { key: 'all', label: 'Semua Aktif', count: statusCounts.all },
    { key: 'diterima', label: 'Diterima', count: statusCounts.diterima },
    { key: 'menunggu', label: 'Menunggu', count: statusCounts.menunggu },
    { key: 'ditolak', label: 'Ditolak', count: statusCounts.ditolak },
    ...(statusCounts.lainnya > 0
      ? [{ key: 'lainnya', label: 'Lainnya', count: statusCounts.lainnya }]
      : []),
  ];

  return (
    <section id="daftar-mitra" className="scroll-mt-24 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Users className="h-4 w-4 text-[#0B3D91]" />
          <span>Daftar Mitra Jalur Prestasi</span>
          <span className="inline-flex items-center rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
            {filteredRecords.length.toLocaleString('id-ID')}
          </span>
        </h2>

        <div className="flex items-center gap-2">
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-600/25 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Filter Toolbar */}
        <div className="space-y-3 border-b border-slate-100 bg-slate-50/60 p-4">
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
            {/* Search */}
            <div className="relative md:col-span-6">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, email, ID undangan, desa, atau no. telepon..."
                aria-label="Cari mitra"
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-9 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Kecamatan Select */}
            <div className="md:col-span-3">
              <select
                aria-label="Filter Kecamatan"
                value={selectedKecamatan}
                onChange={(e) => onChangeKecamatan(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-700 transition focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Semua Kecamatan ({kecamatans.length})</option>
                {kecamatans.map((kec) => (
                  <option key={kec} value={kec}>
                    {kec} ({kecCounts.get(kec) || 0})
                  </option>
                ))}
              </select>
            </div>

            {/* Batas Respon Select */}
            <div className="md:col-span-3">
              <select
                aria-label="Filter Batas Respon"
                value={selectedBatas}
                onChange={(e) => setSelectedBatas(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-700 transition focus:border-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Semua Batas Respon</option>
                {batasResponList.map((batas) => (
                  <option key={batas} value={batas}>
                    {batas}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Status Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {statusTabs.map((tab) => {
                const isActive = selectedStatus === tab.key;
                let activeClass = 'bg-[#0B3D91] text-white shadow-sm';
                if (tab.key === 'diterima') {
                  activeClass = 'bg-emerald-600 text-white shadow-sm';
                } else if (tab.key === 'menunggu') {
                  activeClass = 'bg-amber-500 text-white shadow-sm';
                } else if (tab.key === 'ditolak') {
                  activeClass = 'bg-rose-600 text-white shadow-sm';
                }
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onChangeStatus(tab.key)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer tabular-nums ${
                      isActive
                        ? activeClass
                        : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {statusCounts.dibatalkan > 0 && (
              <button
                type="button"
                onClick={() =>
                  onChangeStatus(
                    selectedStatus === 'dibatalkan' ? 'all' : 'dibatalkan'
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer tabular-nums ${
                  selectedStatus === 'dibatalkan'
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'bg-white text-slate-500 ring-1 ring-inset ring-dashed ring-slate-300 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                <span>Dibatalkan Satker</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    selectedStatus === 'dibatalkan'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {statusCounts.dibatalkan}
                </span>
              </button>
            )}
          </div>

          {selectedStatus === 'dibatalkan' && (
            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
              <span>
                Menampilkan baris berstatus <strong>Dibatalkan Satker</strong>.
                Baris ini <strong>dikecualikan</strong> dari Total Undangan
                Terkirim, grafik, dan rekap kuota kecamatan.
              </span>
            </div>
          )}
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-11 px-3 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleSort('no')}
                    className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                  >
                    No <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2.5 py-3 min-w-[200px]">
                  <button
                    type="button"
                    onClick={() => handleSort('namaLengkap')}
                    className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                  >
                    Nama Mitra & Email <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2.5 py-3 min-w-[130px]">
                  <button
                    type="button"
                    onClick={() => handleSort('kecamatan')}
                    className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                  >
                    Kecamatan <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2.5 py-3 min-w-[115px]">No. Telepon</th>
                <th className="px-2.5 py-3 min-w-[110px]">Formasi</th>
                <th className="px-2.5 py-3 min-w-[140px]">
                  <button
                    type="button"
                    onClick={() => handleSort('statusRaw')}
                    className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                  >
                    Status <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2.5 py-3 min-w-[118px]">
                  <button
                    type="button"
                    onClick={() => handleSort('batasRespon')}
                    className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                  >
                    Batas Respon <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-2.5 py-3 min-w-[118px]">
                  <button
                    type="button"
                    onClick={() => handleSort('waktuKeputusan')}
                    className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                  >
                    Keputusan <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 text-center min-w-[104px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center">
                    <div className="mx-auto max-w-sm space-y-2">
                      <p className="text-sm font-semibold text-slate-700">
                        Tidak ada mitra yang sesuai filter
                      </p>
                      <p className="text-xs text-slate-500">
                        Coba ubah kata kunci pencarian atau reset filter
                        kecamatan/status.
                      </p>
                      {hasActiveFilter && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0B3D91] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#00529B] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reset Semua Filter</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec) => {
                  const rowKey = `${rec.idUndangan}-${rec.no}`;
                  const waPhone =
                    rec.statusCategory === 'menunggu'
                      ? rec.waPhone || normalizeWhatsAppPhone(rec.noTelepon)
                      : null;
                  const waHref = waPhone
                    ? buildWhatsAppUrl(
                        waPhone,
                        buildWhatsAppReminderMessage(rec)
                      )
                    : null;

                  return (
                    <tr
                      key={rowKey}
                      className="transition hover:bg-slate-50/90"
                    >
                      <td className="px-3 py-3 text-center font-mono text-[11px] text-slate-500 tabular-nums">
                        {rec.no}
                      </td>
                      <td className="px-2.5 py-3">
                        <div className="font-semibold text-slate-900">
                          {rec.namaLengkap || '-'}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                          <span className="font-mono">{rec.email || '-'}</span>
                          {rec.idUndangan && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.2 font-mono text-[10px] text-slate-600">
                              ID {rec.idUndangan}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2.5 py-3">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                          <span>{rec.kecamatan}</span>
                          {rec.kecamatanSource === 'eligible' && (
                            <span
                              className="inline-block h-1.5 w-1.5 rounded-full bg-[#00529B]"
                              title="Kecamatan dicocokkan dari sheet Eligible berdasarkan email"
                            />
                          )}
                        </div>
                        {rec.desaKelurahan && rec.desaKelurahan !== '-' && (
                          <div className="mt-0.5 text-[11px] text-slate-500 capitalize">
                            {rec.desaKelurahan.toLowerCase()}
                          </div>
                        )}
                      </td>
                      <td className="px-2.5 py-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                        {rec.noTelepon || '-'}
                      </td>
                      <td className="px-2.5 py-3 text-[11px] text-slate-600">
                        <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-medium">
                          {rec.formasiPosisi.replace(/^mitra-/i, '') || '-'}
                        </span>
                      </td>
                      <td className="px-2.5 py-3">
                        <StatusBadge record={rec} />
                        {selectedStatus === 'dibatalkan' &&
                          rec.keteranganAlasan &&
                          rec.keteranganAlasan !== '-' && (
                            <p className="mt-1 max-w-[220px] text-[10px] leading-snug text-slate-500">
                              {rec.keteranganAlasan}
                            </p>
                          )}
                      </td>
                      <td className="px-2.5 py-3 whitespace-nowrap text-[11px] text-slate-600 tabular-nums">
                        {rec.batasRespon || '-'}
                      </td>
                      <td className="px-2.5 py-3 whitespace-nowrap text-[11px] text-slate-600 tabular-nums">
                        {rec.waktuKeputusan || '-'}
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        {rec.statusCategory === 'menunggu' ? (
                          waHref ? (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#15803D] focus:outline-none focus:ring-2 focus:ring-green-500/40"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyReminder(rowKey, rec)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 cursor-pointer"
                            >
                              {copiedId === rowKey ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  <span className="text-emerald-700">
                                    Tersalin
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Salin Pesan</span>
                                </>
                              )}
                            </button>
                          )
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span>
              Menampilkan <strong>{rangeStart}</strong>–<strong>{rangeEnd}</strong>{' '}
              dari <strong>{filteredRecords.length.toLocaleString('id-ID')}</strong>{' '}
              data
            </span>
            <select
              aria-label="Baris per halaman"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:border-[#00529B] focus:outline-none"
            >
              <option value={25}>25 / hal</option>
              <option value={50}>50 / hal</option>
              <option value={100}>100 / hal</option>
              <option value={0}>Semua</option>
            </select>
          </div>

          {pageSize > 0 && totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </button>
              <span className="px-2 font-medium text-slate-700 tabular-nums">
                Hal {safePage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
