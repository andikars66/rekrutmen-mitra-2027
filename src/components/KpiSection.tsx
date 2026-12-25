'use client';

import {
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  Send,
  Target,
  XCircle,
} from 'lucide-react';
import type { SnapshotSummary } from '@/lib/types';

interface KpiSectionProps {
  targetKuota: number;
  summary: SnapshotSummary;
  totalDriveFiles: number;
  kecamatanCount: number;
  activeStatusFilter: string;
  onQuickStatusFilter: (status: string) => void;
}

function DeltaPill({ value }: { value?: number }) {
  if (value === undefined || value === 0) return null;
  const isPositive = value > 0;
  return (
    <span
      className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
        isPositive
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
          : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20'
      }`}
      title="Perubahan dibanding file update sebelumnya"
    >
      {isPositive ? `+${value}` : value}
    </span>
  );
}

function formatPct(num: number, denom: number): string {
  if (denom <= 0) return '0,0%';
  return `${((num / denom) * 100).toFixed(1).replace('.', ',')}%`;
}

export function KpiSection({
  targetKuota,
  summary,
  totalDriveFiles,
  kecamatanCount,
  activeStatusFilter,
  onQuickStatusFilter,
}: KpiSectionProps) {
  const { undanganTerkirim, diterima, menunggu, ditolak, dibatalkanSatker, delta } =
    summary;

  const belumTerkirim = Math.max(0, targetKuota - undanganTerkirim);
  const sisaTarget = Math.max(0, targetKuota - diterima);

  // Stacked progress bar percentages relative to targetKuota
  const barDenom = Math.max(targetKuota, undanganTerkirim, 1);
  const pctDiterimaBar = (diterima / barDenom) * 100;
  const pctMenungguBar = (menunggu / barDenom) * 100;
  const pctDitolakBar = (ditolak / barDenom) * 100;

  // Split display date/time for card #6
  const [datePart, timePart] = summary.updatedAtDisplay.includes(',')
    ? summary.updatedAtDisplay.split(',').map((s) => s.trim())
    : [summary.updatedAtDisplay, ''];

  return (
    <section className="space-y-4">
      {/* Hero Dual-Layer Quota Progress Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Progres Pemenuhan Kuota Mitra 2027
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B3D91] tabular-nums">
                {formatPct(diterima, targetKuota)}
              </span>
              <span className="text-sm sm:text-base font-semibold text-slate-700 tabular-nums">
                {diterima.toLocaleString('id-ID')} /{' '}
                {targetKuota.toLocaleString('id-ID')} diterima
              </span>
              {delta && delta.diterima !== 0 && <DeltaPill value={delta.diterima} />}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
            <span>
              Terkirim:{' '}
              <strong className="text-slate-900">
                {undanganTerkirim.toLocaleString('id-ID')}
              </strong>{' '}
              ({formatPct(undanganTerkirim, targetKuota)})
            </span>
            <span className="text-slate-300">•</span>
            <span>
              Belum terkirim:{' '}
              <strong className="text-slate-900">
                {belumTerkirim.toLocaleString('id-ID')}
              </strong>
            </span>
            <span className="text-slate-300">•</span>
            <span>
              Sisa target:{' '}
              <strong className="text-[#0B3D91]">
                {sisaTarget.toLocaleString('id-ID')}
              </strong>
            </span>
          </div>
        </div>

        {/* Stacked Progress Bar */}
        <div className="mt-4 h-4 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/70 flex">
          {pctDiterimaBar > 0 && (
            <div
              className="h-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${pctDiterimaBar}%` }}
              title={`Diterima: ${diterima} (${formatPct(diterima, targetKuota)})`}
            />
          )}
          {pctMenungguBar > 0 && (
            <div
              className="h-full bg-amber-400 transition-all duration-500"
              style={{ width: `${pctMenungguBar}%` }}
              title={`Menunggu Konfirmasi: ${menunggu} (${formatPct(menunggu, targetKuota)})`}
            />
          )}
          {pctDitolakBar > 0 && (
            <div
              className="h-full bg-rose-500 transition-all duration-500"
              style={{ width: `${pctDitolakBar}%` }}
              title={`Ditolak: ${ditolak} (${formatPct(ditolak, targetKuota)})`}
            />
          )}
        </div>

        {/* Legend + Excluded note */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Diterima <strong className="text-slate-800 tabular-nums">{diterima}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Menunggu{' '}
              <strong className="text-slate-800 tabular-nums">{menunggu}</strong>
            </span>
            {ditolak > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Ditolak{' '}
                <strong className="text-slate-800 tabular-nums">{ditolak}</strong>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-200 ring-1 ring-slate-300" />
              Belum Terkirim{' '}
              <strong className="text-slate-800 tabular-nums">{belumTerkirim}</strong>
            </span>
          </div>

          {dibatalkanSatker > 0 && (
            <button
              type="button"
              onClick={() => onQuickStatusFilter('dibatalkan')}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
            >
              <Info className="h-3.5 w-3.5 text-slate-500" />
              <span>
                {dibatalkanSatker} baris <strong>Dibatalkan Satker</strong>{' '}
                dikecualikan dari hitungan aktif — lihat
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {/* 1. Target Kuota */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Target Kuota
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#0B3D91]">
              <Target className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {targetKuota.toLocaleString('id-ID')}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {kecamatanCount} Kecamatan · Mitra 2027
          </p>
        </div>

        {/* 2. Undangan Terkirim */}
        <button
          type="button"
          onClick={() => onQuickStatusFilter('all')}
          className={`text-left rounded-xl border p-4 shadow-sm transition cursor-pointer ${
            activeStatusFilter === 'all'
              ? 'border-[#00529B]/50 bg-blue-50/30 ring-1 ring-[#00529B]/20'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Undangan Terkirim
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <Send className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
              {undanganTerkirim.toLocaleString('id-ID')}
            </span>
            <DeltaPill value={delta?.terkirim} />
          </div>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {formatPct(undanganTerkirim, targetKuota)} dari kuota ·{' '}
            {belumTerkirim} sisa kirim
          </p>
        </button>

        {/* 3. Undangan Diterima */}
        <button
          type="button"
          onClick={() => onQuickStatusFilter('diterima')}
          className={`text-left rounded-xl border p-4 shadow-sm transition cursor-pointer ${
            activeStatusFilter === 'diterima'
              ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500/25'
              : 'border-slate-200 bg-white hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Undangan Diterima
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
              {diterima.toLocaleString('id-ID')}
            </span>
            <DeltaPill value={delta?.diterima} />
          </div>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {formatPct(diterima, undanganTerkirim)} dr terkirim ·{' '}
            {formatPct(diterima, targetKuota)} kuota
          </p>
        </button>

        {/* 4. Menunggu Konfirmasi */}
        <button
          type="button"
          onClick={() => onQuickStatusFilter('menunggu')}
          className={`text-left rounded-xl border p-4 shadow-sm transition cursor-pointer ${
            activeStatusFilter === 'menunggu'
              ? 'border-amber-500 bg-amber-50/40 ring-1 ring-amber-500/25'
              : 'border-slate-200 bg-white hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Menunggu Konfirmasi
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-amber-700 tabular-nums">
              {menunggu.toLocaleString('id-ID')}
            </span>
            <DeltaPill value={delta?.menunggu} />
          </div>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {formatPct(menunggu, undanganTerkirim)} dari terkirim
          </p>
        </button>

        {/* 5. Undangan Ditolak */}
        <button
          type="button"
          onClick={() => onQuickStatusFilter('ditolak')}
          className={`text-left rounded-xl border p-4 shadow-sm transition cursor-pointer ${
            activeStatusFilter === 'ditolak'
              ? 'border-rose-500 bg-rose-50/40 ring-1 ring-rose-500/25'
              : 'border-slate-200 bg-white hover:border-rose-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Undangan Ditolak
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <XCircle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-rose-700 tabular-nums">
              {ditolak.toLocaleString('id-ID')}
            </span>
            <DeltaPill value={delta?.ditolak} />
          </div>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {formatPct(ditolak, undanganTerkirim)} dari terkirim
          </p>
        </button>

        {/* 6. Update Terakhir */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Update Terakhir
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <RefreshCw className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-2">
            <div className="text-sm font-bold text-slate-900 leading-snug tabular-nums">
              {datePart}
            </div>
            {timePart && (
              <div className="font-mono text-xs font-semibold text-[#00529B] tabular-nums">
                {timePart}
              </div>
            )}
          </div>
          <p
            className="mt-1 truncate text-[11px] text-slate-500"
            title={summary.fileName}
          >
            {totalDriveFiles} file update di Drive
          </p>
        </div>
      </div>
    </section>
  );
}
