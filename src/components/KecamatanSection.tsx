'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Filter,
  MapPin,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { KecamatanStat } from '@/lib/types';

interface KecamatanSectionProps {
  stats: KecamatanStat[];
  targetKuota: number;
  selectedKecamatan: string;
  onSelectKecamatan: (kecamatan: string) => void;
}

type SortKey =
  | 'kecamatan'
  | 'kuota'
  | 'terkirim'
  | 'diterima'
  | 'menunggu'
  | 'ditolak'
  | 'sisaTarget'
  | 'persenDiterima';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: KecamatanStat }>;
}

function KecamatanTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur text-xs">
      <div className="font-bold text-slate-900 mb-1.5 flex items-center justify-between gap-4">
        <span>{row.kecamatan}</span>
        <span className="font-mono text-[#0B3D91]">{row.persenDiterima}%</span>
      </div>
      <div className="space-y-1 text-slate-600 tabular-nums">
        <div className="flex justify-between gap-4">
          <span>Kuota Mitra 2027</span>
          <strong className="text-slate-900">{row.kuota}</strong>
        </div>
        <div className="flex justify-between gap-4">
          <span>Undangan Terkirim</span>
          <strong className="text-slate-900">
            {row.terkirim} ({row.persenTerkirim}%)
          </strong>
        </div>
        <div className="flex justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Diterima
          </span>
          <strong className="text-emerald-700">{row.diterima}</strong>
        </div>
        <div className="flex justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Menunggu
          </span>
          <strong className="text-amber-700">{row.menunggu}</strong>
        </div>
        <div className="flex justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Ditolak
          </span>
          <strong className="text-rose-700">{row.ditolak}</strong>
        </div>
        <div className="flex justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-200 ring-1 ring-slate-300" />
            Belum Terkirim
          </span>
          <strong className="text-slate-700">{row.belumTerkirim}</strong>
        </div>
        <div className="mt-1.5 border-t border-slate-100 pt-1.5 flex justify-between gap-4">
          <span>Sisa Target Diterima</span>
          <strong className="text-[#0B3D91]">{row.sisaTarget}</strong>
        </div>
      </div>
    </div>
  );
}

export function KecamatanSection({
  stats,
  targetKuota,
  selectedKecamatan,
  onSelectKecamatan,
}: KecamatanSectionProps) {
  const [sortKey, setSortKey] = useState<SortKey>('persenDiterima');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'kecamatan' ? 'asc' : 'desc');
    }
  };

  const sortedStats = useMemo(() => {
    const copy = [...stats];
    copy.sort((a, b) => {
      if (sortKey === 'kecamatan') {
        return sortDir === 'asc'
          ? a.kecamatan.localeCompare(b.kecamatan, 'id-ID')
          : b.kecamatan.localeCompare(a.kecamatan, 'id-ID');
      }
      const diff = a[sortKey] - b[sortKey];
      if (diff !== 0) return sortDir === 'asc' ? diff : -diff;
      return a.kecamatan.localeCompare(b.kecamatan, 'id-ID');
    });
    return copy;
  }, [stats, sortKey, sortDir]);

  const chartData = useMemo(
    () => [...stats].sort((a, b) => b.persenDiterima - a.persenDiterima),
    [stats]
  );

  const totals = useMemo(() => {
    return stats.reduce(
      (acc, s) => ({
        kuota: acc.kuota + s.kuota,
        terkirim: acc.terkirim + s.terkirim,
        diterima: acc.diterima + s.diterima,
        menunggu: acc.menunggu + s.menunggu,
        ditolak: acc.ditolak + s.ditolak,
        sisaTarget: acc.sisaTarget + s.sisaTarget,
        belumTerkirim: acc.belumTerkirim + s.belumTerkirim,
        penuhKirim: acc.penuhKirim + (s.kuota > 0 && s.terkirim >= s.kuota ? 1 : 0),
        belumAdaKirim: acc.belumAdaKirim + (s.kuota > 0 && s.terkirim === 0 ? 1 : 0),
      }),
      {
        kuota: 0,
        terkirim: 0,
        diterima: 0,
        menunggu: 0,
        ditolak: 0,
        sisaTarget: 0,
        belumTerkirim: 0,
        penuhKirim: 0,
        belumAdaKirim: 0,
      }
    );
  }, [stats]);

  const totalPctDiterima =
    targetKuota > 0 ? ((totals.diterima / targetKuota) * 100).toFixed(1) : '0.0';

  const toggleKecamatan = (kec: string) => {
    onSelectKecamatan(selectedKecamatan === kec ? '' : kec);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <MapPin className="h-4 w-4 text-[#0B3D91]" />
            <span>Rekap & Kuota per Kecamatan ({stats.length} Kecamatan)</span>
          </h2>
          <p className="text-xs text-slate-500">
            Kecamatan dicocokkan berdasarkan email dari sheet{' '}
            <span className="font-semibold text-slate-700">Eligible</span>; kuota
            dari sheet <span className="font-semibold text-slate-700">Kuota Kecamatan</span>{' '}
            (klik batang/baris untuk memfilter tabel mitra).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 tabular-nums">
            {totals.penuhKirim}/{stats.length} kecamatan terkirim penuh
          </span>
          {totals.belumAdaKirim > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 tabular-nums">
              <AlertCircle className="h-3.5 w-3.5" />
              {totals.belumAdaKirim} belum terkirim
            </span>
          )}
          {selectedKecamatan && (
            <button
              type="button"
              onClick={() => onSelectKecamatan('')}
              className="inline-flex items-center gap-1 rounded-full bg-[#0B3D91] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00529B] cursor-pointer"
            >
              <Filter className="h-3 w-3" />
              <span>{selectedKecamatan}</span>
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Stacked Horizontal Bar Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm xl:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">
              Distribusi Status vs Kuota
            </h3>
            <span className="text-[11px] text-slate-500">
              Urut % diterima tertinggi
            </span>
          </div>
          <div className="h-[440px] w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  barSize={18}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="kecamatan"
                    width={122}
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<KecamatanTooltip />}
                    cursor={{ fill: '#F1F5F9', opacity: 0.7 }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                    iconType="circle"
                    iconSize={8}
                  />
                  <Bar
                    dataKey="diterima"
                    name="Diterima"
                    stackId="a"
                    fill="#10B981"
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data && data.kecamatan) {
                        toggleKecamatan(String(data.kecamatan));
                      }
                    }}
                  />
                  <Bar
                    dataKey="menunggu"
                    name="Menunggu"
                    stackId="a"
                    fill="#F59E0B"
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data && data.kecamatan) {
                        toggleKecamatan(String(data.kecamatan));
                      }
                    }}
                  />
                  <Bar
                    dataKey="ditolak"
                    name="Ditolak"
                    stackId="a"
                    fill="#F43F5E"
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data && data.kecamatan) {
                        toggleKecamatan(String(data.kecamatan));
                      }
                    }}
                  />
                  <Bar
                    dataKey="belumTerkirim"
                    name="Belum Terkirim"
                    stackId="a"
                    fill="#E2E8F0"
                    radius={[0, 4, 4, 0]}
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data && data.kecamatan) {
                        toggleKecamatan(String(data.kecamatan));
                      }
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />
            )}
          </div>
        </div>

        {/* Sortable Table */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-7 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <h3 className="text-sm font-semibold text-slate-800">
              Tabel Rekapitulasi Kecamatan
            </h3>
            <span className="text-[11px] text-slate-500">
              Klik header untuk urutkan
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort('kecamatan')}
                      className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                    >
                      Kecamatan <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-1.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('kuota')}
                      className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                    >
                      Kuota <ArrowUpDown className="h-2.5 w-2.5" />
                    </button>
                  </th>
                  <th className="px-1.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('terkirim')}
                      className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                    >
                      Kirim <ArrowUpDown className="h-2.5 w-2.5" />
                    </button>
                  </th>
                  <th className="px-1.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('diterima')}
                      className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                    >
                      Terima <ArrowUpDown className="h-2.5 w-2.5" />
                    </button>
                  </th>
                  <th className="px-1.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('menunggu')}
                      className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                    >
                      Tunggu <ArrowUpDown className="h-2.5 w-2.5" />
                    </button>
                  </th>
                  <th className="px-1.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('ditolak')}
                      className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                    >
                      Tolak <ArrowUpDown className="h-2.5 w-2.5" />
                    </button>
                  </th>
                  <th className="px-1.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('sisaTarget')}
                      className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                    >
                      Sisa <ArrowUpDown className="h-2.5 w-2.5" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right min-w-[104px]">
                    <button
                      type="button"
                      onClick={() => handleSort('persenDiterima')}
                      className="inline-flex items-center gap-0.5 hover:text-slate-800 cursor-pointer"
                    >
                      Capaian <ArrowUpDown className="h-2.5 w-2.5" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {sortedStats.map((row) => {
                  const isSelected = selectedKecamatan === row.kecamatan;
                  const isZeroSent = row.kuota > 0 && row.terkirim === 0;
                  const hasGap = row.belumTerkirim > 0;
                  return (
                    <tr
                      key={row.kecamatanKey}
                      onClick={() => toggleKecamatan(row.kecamatan)}
                      className={`transition cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/80'
                          : isZeroSent
                            ? 'bg-amber-50/40 hover:bg-amber-50/70'
                            : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-3 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{row.kecamatan}</span>
                          {isZeroSent && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                              Belum
                            </span>
                          )}
                          {!isZeroSent && hasGap && (
                            <span
                              className="rounded bg-slate-100 px-1 py-0.5 text-[9px] font-medium text-slate-600"
                              title={`Masih ada ${row.belumTerkirim} kuota belum dikirim undangan`}
                            >
                              -{row.belumTerkirim}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-1.5 py-2.5 text-right font-medium text-slate-700">
                        {row.kuota}
                      </td>
                      <td className="px-1.5 py-2.5 text-right font-medium text-slate-900">
                        {row.terkirim}
                      </td>
                      <td className="px-1.5 py-2.5 text-right font-semibold text-emerald-700">
                        {row.diterima}
                      </td>
                      <td className="px-1.5 py-2.5 text-right font-medium text-amber-700">
                        {row.menunggu}
                      </td>
                      <td className="px-1.5 py-2.5 text-right font-medium text-rose-600">
                        {row.ditolak}
                      </td>
                      <td className="px-1.5 py-2.5 text-right font-semibold text-[#0B3D91]">
                        {row.sisaTarget}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="h-2 w-12 overflow-hidden rounded-full bg-slate-100 shrink-0">
                            <div
                              className={`h-full rounded-full ${
                                row.persenDiterima >= 80
                                  ? 'bg-emerald-500'
                                  : row.persenDiterima >= 50
                                    ? 'bg-[#00529B]'
                                    : row.persenDiterima > 0
                                      ? 'bg-amber-400'
                                      : 'bg-slate-200'
                              }`}
                              style={{
                                width: `${Math.min(100, row.persenDiterima)}%`,
                              }}
                            />
                          </div>
                          <span className="w-10 text-right font-mono text-[11px] font-semibold text-slate-700">
                            {row.persenDiterima.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900 tabular-nums">
                <tr>
                  <td className="px-3 py-2.5">Total Kab. Lombok Tengah</td>
                  <td className="px-1.5 py-2.5 text-right">{totals.kuota}</td>
                  <td className="px-1.5 py-2.5 text-right">{totals.terkirim}</td>
                  <td className="px-1.5 py-2.5 text-right text-emerald-700">
                    {totals.diterima}
                  </td>
                  <td className="px-1.5 py-2.5 text-right text-amber-700">
                    {totals.menunggu}
                  </td>
                  <td className="px-1.5 py-2.5 text-right text-rose-600">
                    {totals.ditolak}
                  </td>
                  <td className="px-1.5 py-2.5 text-right text-[#0B3D91]">
                    {totals.sisaTarget}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-[11px]">
                    {totalPctDiterima}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
