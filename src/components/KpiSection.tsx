'use client';

import {
  CheckCircle2,
  Clock,
  Send,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type { SnapshotSummary } from '@/lib/types';

interface KpiSectionProps {
  targetKuota: number;
  summary: SnapshotSummary;
  onQuickStatusFilter: (status: string) => void;
}

function formatPct(num: number, denom: number): string {
  if (denom <= 0) return '0,0%';
  return `${((num / denom) * 100).toFixed(1).replace('.', ',')}%`;
}

export function KpiSection({
  targetKuota,
  summary,
  onQuickStatusFilter,
}: KpiSectionProps) {
  const { undanganTerkirim, diterima, menunggu, ditolak } = summary;
  const barDenom = Math.max(targetKuota, undanganTerkirim, 1);
  const pctDiterimaBar = (diterima / barDenom) * 100;
  const pctMenungguBar = (menunggu / barDenom) * 100;
  const pctDitolakBar = (ditolak / barDenom) * 100;

  return (
    <section
      aria-label="Ringkasan KPI"
      className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
    >
      {/* 1. Target Kuota */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Target Kuota
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-700">
            <Target className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-1.5 text-2xl sm:text-[26px] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">
          {targetKuota.toLocaleString('id-ID')}
        </div>
      </div>

      {/* 2. Progres Kuota */}
      <div className="rounded-xl border border-[#0B3D91]/25 bg-gradient-to-br from-blue-50/80 to-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-[#0B3D91]">
            Progres Kuota
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0B3D91]/10 text-[#0B3D91]">
            <TrendingUp className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-1">
          <span className="text-2xl sm:text-[26px] font-extrabold leading-none tracking-tight text-[#0B3D91] tabular-nums">
            {formatPct(diterima, targetKuota)}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
            {diterima}/{targetKuota}
          </span>
        </div>
        <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
          {pctDiterimaBar > 0 && (
            <div
              className="h-full bg-emerald-500"
              style={{ width: `${pctDiterimaBar}%` }}
            />
          )}
          {pctMenungguBar > 0 && (
            <div
              className="h-full bg-amber-400"
              style={{ width: `${pctMenungguBar}%` }}
            />
          )}
          {pctDitolakBar > 0 && (
            <div
              className="h-full bg-rose-500"
              style={{ width: `${pctDitolakBar}%` }}
            />
          )}
        </div>
      </div>

      {/* 3. Undangan Terkirim */}
      <button
        type="button"
        onClick={() => onQuickStatusFilter('all')}
        className="group rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-sky-300 hover:shadow cursor-pointer"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 group-hover:text-sky-700">
            Terkirim
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-50 text-sky-600">
            <Send className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-1">
          <span className="text-2xl sm:text-[26px] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">
            {undanganTerkirim.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] font-semibold text-sky-700 tabular-nums">
            {formatPct(undanganTerkirim, targetKuota)}
          </span>
        </div>
      </button>

      {/* 4. Diterima */}
      <button
        type="button"
        onClick={() => onQuickStatusFilter('diterima')}
        className="group rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-emerald-300 hover:shadow cursor-pointer"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 group-hover:text-emerald-700">
            Diterima
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-1">
          <span className="text-2xl sm:text-[26px] font-extrabold leading-none tracking-tight text-emerald-700 tabular-nums">
            {diterima.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] font-semibold text-emerald-600 tabular-nums">
            {formatPct(diterima, undanganTerkirim)}
          </span>
        </div>
      </button>

      {/* 5. Menunggu */}
      <button
        type="button"
        onClick={() => onQuickStatusFilter('menunggu')}
        className="group rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-amber-300 hover:shadow cursor-pointer"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 group-hover:text-amber-700">
            Menunggu
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600">
            <Clock className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-1">
          <span className="text-2xl sm:text-[26px] font-extrabold leading-none tracking-tight text-amber-600 tabular-nums">
            {menunggu.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] font-semibold text-amber-600 tabular-nums">
            {formatPct(menunggu, undanganTerkirim)}
          </span>
        </div>
      </button>

      {/* 6. Ditolak */}
      <button
        type="button"
        onClick={() => onQuickStatusFilter('ditolak')}
        className="group rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition hover:border-rose-300 hover:shadow cursor-pointer"
      >
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 group-hover:text-rose-700">
            Ditolak
          </span>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-rose-50 text-rose-600">
            <XCircle className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-1">
          <span className="text-2xl sm:text-[26px] font-extrabold leading-none tracking-tight text-rose-600 tabular-nums">
            {ditolak.toLocaleString('id-ID')}
          </span>
          <span className="text-[11px] font-semibold text-rose-500 tabular-nums">
            {formatPct(ditolak, undanganTerkirim)}
          </span>
        </div>
      </button>
    </section>
  );
}
