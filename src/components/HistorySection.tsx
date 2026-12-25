'use client';

import { useEffect, useMemo, useState } from 'react';
import { History, TrendingUp } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SnapshotSummary } from '@/lib/types';

interface HistorySectionProps {
  history: SnapshotSummary[];
  targetKuota: number;
  selectedFileId: string;
  totalDriveFiles: number;
  onSelectSnapshot: (fileId: string) => void;
}

function shortTimestampLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Makassar',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(d)
    .replace(/\./g, ':');
}

function InlineDelta({ value }: { value?: number }) {
  if (value === undefined || value === 0) return null;
  const isPos = value > 0;
  return (
    <span
      className={`ml-1 text-[10px] font-semibold tabular-nums ${
        isPos ? 'text-emerald-600' : 'text-rose-600'
      }`}
    >
      ({isPos ? `+${value}` : value})
    </span>
  );
}

export function HistorySection({
  history,
  targetKuota,
  selectedFileId,
  totalDriveFiles,
  onSelectSnapshot,
}: HistorySectionProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Chronological order for the trend chart
  const chartData = useMemo(() => {
    return [...history]
      .reverse()
      .map((snap) => ({
        ...snap,
        label: shortTimestampLabel(snap.updatedAtIso),
      }));
  }, [history]);

  if (history.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <History className="h-4 w-4 text-[#0B3D91]" />
            <span>Riwayat Update Data (Google Drive)</span>
          </h2>
          <p className="text-xs text-slate-500">
            Menampilkan {history.length} snapshot terbaru dari total{' '}
            {totalDriveFiles} file Excel di folder Drive. Klik{' '}
            <span className="font-semibold text-slate-700">Lihat</span> untuk
            memeriksa data pada waktu tertentu.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Trend Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <TrendingUp className="h-4 w-4 text-[#00529B]" />
              <span>Tren Progres Antar Update</span>
            </h3>
            <span className="text-[11px] text-slate-500">Target: {targetKuota}</span>
          </div>
          <div className="h-[260px] w-full">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chartData}
                  margin={{ top: 12, right: 16, left: -8, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="gradDiterima" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, Math.max(targetKuota + 35, 500)]}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 12,
                      borderColor: '#E2E8F0',
                      boxShadow: '0 10px 15px -3px rgba(15, 23, 42, 0.08)',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11, paddingTop: 6 }}
                    iconType="circle"
                    iconSize={8}
                  />
                  <ReferenceLine
                    y={targetKuota}
                    stroke="#0B3D91"
                    strokeDasharray="4 4"
                    label={{
                      value: `Target ${targetKuota}`,
                      position: 'insideTopRight',
                      fill: '#0B3D91',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="undanganTerkirim"
                    name="Terkirim"
                    stroke="#0EA5E9"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="diterima"
                    name="Diterima"
                    stroke="#10B981"
                    strokeWidth={2.5}
                    fill="url(#gradDiterima)"
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="menunggu"
                    name="Menunggu"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    dot={{ r: 3.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="ditolak"
                    name="Ditolak"
                    stroke="#F43F5E"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />
            )}
          </div>
        </div>

        {/* Snapshot History Table */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <h3 className="text-sm font-semibold text-slate-800">
              Daftar File Update (Terbaru di Atas)
            </h3>
            <span className="text-[11px] text-slate-500">
              Delta dihitung vs file sebelumnya
            </span>
          </div>
          <div className="overflow-x-auto max-h-[292px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5">Waktu Ekspor & File</th>
                  <th className="px-2 py-2.5 text-right">Kirim</th>
                  <th className="px-2 py-2.5 text-right">Terima</th>
                  <th className="px-2 py-2.5 text-right">Tunggu</th>
                  <th className="px-2 py-2.5 text-right">Tolak</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {history.map((snap, idx) => {
                  const isActive = snap.fileId === selectedFileId;
                  return (
                    <tr
                      key={snap.fileId}
                      className={
                        isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }
                    >
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800 whitespace-nowrap">
                          <span>{snap.updatedAtDisplay}</span>
                          {idx === 0 && (
                            <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0B3D91]">
                              Terbaru
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] text-slate-400">
                          <span
                            className="max-w-[230px] truncate font-mono"
                            title={snap.fileName}
                          >
                            {snap.fileName}
                          </span>
                          {snap.dibatalkanSatker > 0 && (
                            <span>({snap.dibatalkanSatker} batal satker)</span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-2.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {snap.undanganTerkirim}
                        <InlineDelta value={snap.delta?.terkirim} />
                      </td>
                      <td className="px-2 py-2.5 text-right font-semibold text-emerald-700 whitespace-nowrap">
                        {snap.diterima}
                        <InlineDelta value={snap.delta?.diterima} />
                      </td>
                      <td className="px-2 py-2.5 text-right font-medium text-amber-700 whitespace-nowrap">
                        {snap.menunggu}
                        <InlineDelta value={snap.delta?.menunggu} />
                      </td>
                      <td className="px-2 py-2.5 text-right font-medium text-rose-600 whitespace-nowrap">
                        {snap.ditolak}
                        <InlineDelta value={snap.delta?.ditolak} />
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        {isActive ? (
                          <span className="inline-flex items-center rounded-md bg-[#0B3D91]/10 px-2 py-1 text-[11px] font-semibold text-[#0B3D91]">
                            Aktif
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectSnapshot(snap.fileId)}
                            className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-[#00529B] hover:text-[#0B3D91] cursor-pointer"
                          >
                            Lihat
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
