'use client';

import {
  Clock,
  LayoutDashboard,
  RefreshCw,
  Users,
} from 'lucide-react';

export type DashboardTab = 'dashboard' | 'mitra';

interface DashboardHeaderProps {
  activeTab: DashboardTab;
  onChangeTab: (tab: DashboardTab) => void;
  totalMitraCount: number;
  updatedAtDisplay: string;
  isLoading: boolean;
  autoRefreshSec: number;
  onRefresh: () => void;
  onChangeAutoRefresh: (sec: number) => void;
}

export function DashboardHeader({
  activeTab,
  onChangeTab,
  totalMitraCount,
  updatedAtDisplay,
  isLoading,
  autoRefreshSec,
  onRefresh,
  onChangeAutoRefresh,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand & Controls */}
        <div className="flex flex-col gap-3 pt-3 pb-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.svg"
              alt="Logo BPS Kab. Lombok Tengah"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-xl shadow-sm shadow-blue-900/15"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-tight">
                  Penerimaan Mitra Statistik 2027
                </h1>
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0B3D91] ring-1 ring-inset ring-blue-700/15">
                  Jalur Prestasi
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500">
                <span className="font-medium text-slate-600">
                  BPS Kab. Lombok Tengah
                </span>
                <span className="hidden sm:inline text-slate-300">•</span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-600 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-[#00529B]" />
                  <span>Update: {updatedAtDisplay}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Auto refresh"
              value={autoRefreshSec}
              onChange={(e) => onChangeAutoRefresh(Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-[#00529B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value={0}>Auto: Off</option>
              <option value={120}>Auto: 2 mnt</option>
              <option value={300}>Auto: 5 mnt</option>
            </select>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0B3D91] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span>{isLoading ? 'Memuat...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Menu Utama"
          className="-mb-px flex items-center gap-1 overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => onChangeTab('dashboard')}
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
            className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'dashboard'
                ? 'border-[#0B3D91] text-[#0B3D91]'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('mitra')}
            aria-current={activeTab === 'mitra' ? 'page' : undefined}
            className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
              activeTab === 'mitra'
                ? 'border-[#0B3D91] text-[#0B3D91]'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Daftar Mitra</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                activeTab === 'mitra'
                  ? 'bg-[#0B3D91]/10 text-[#0B3D91]'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {totalMitraCount.toLocaleString('id-ID')}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
