'use client';

import {
  Clock,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  History,
  RefreshCw,
} from 'lucide-react';
import type { SnapshotSummary } from '@/lib/types';

interface DashboardHeaderProps {
  namaSatker: string;
  activeSnapshot: SnapshotSummary;
  history: SnapshotSummary[];
  selectedFileId: string;
  isLatestSnapshot: boolean;
  isLoading: boolean;
  autoRefreshSec: number;
  driveFolderUrl: string;
  spreadsheetUrl: string;
  onSelectSnapshot: (fileId: string) => void;
  onRefresh: () => void;
  onChangeAutoRefresh: (sec: number) => void;
}

export function DashboardHeader({
  namaSatker,
  activeSnapshot,
  history,
  selectedFileId,
  isLatestSnapshot,
  isLoading,
  autoRefreshSec,
  driveFolderUrl,
  spreadsheetUrl,
  onSelectSnapshot,
  onRefresh,
  onChangeAutoRefresh,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Brand & Title */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B3D91] to-[#00529B] text-white shadow-sm shadow-blue-900/20">
              <span className="font-mono text-xs font-semibold tracking-tight">
                5202
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 leading-snug">
                  Penerimaan Mitra Statistik 2027
                </h1>
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3D91] ring-1 ring-inset ring-blue-700/15">
                  Jalur Prestasi
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                <span className="font-medium text-slate-600">{namaSatker}</span>
                <span className="hidden sm:inline text-slate-300">•</span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-[#00529B]" />
                  <span>Update: {activeSnapshot.updatedAtDisplay}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Snapshot Switcher */}
            {history.length > 1 && (
              <div className="relative flex items-center">
                <History className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                <select
                  aria-label="Pilih snapshot data"
                  value={selectedFileId}
                  onChange={(e) => onSelectSnapshot(e.target.value)}
                  disabled={isLoading}
                  className="h-9 max-w-[270px] truncate rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-7 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-[#00529B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
                >
                  {history.map((snap, idx) => (
                    <option key={snap.fileId} value={snap.fileId}>
                      {idx === 0 ? '[Terbaru] ' : ''}
                      {snap.updatedAtDisplay.replace(' WITA', '')} ({snap.undanganTerkirim})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Auto-refresh Selector */}
            <select
              aria-label="Auto refresh interval"
              value={autoRefreshSec}
              onChange={(e) => onChangeAutoRefresh(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-[#00529B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value={0}>Auto: Off</option>
              <option value={120}>Auto: 2 mnt</option>
              <option value={300}>Auto: 5 mnt</option>
            </select>

            {/* Manual Refresh Button */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0B3D91] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#00529B] focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span>{isLoading ? 'Memuat...' : 'Refresh'}</span>
            </button>

            {/* External Links */}
            <div className="hidden xl:flex items-center gap-1.5 pl-1 border-l border-slate-200">
              <a
                href={driveFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka Folder Sumber Google Drive"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                <FolderOpen className="h-3.5 w-3.5 text-amber-600" />
                <span>Drive</span>
                <ExternalLink className="h-3 w-3 text-slate-400" />
              </a>
              <a
                href={spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka Google Sheet Eligible & Kuota"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                <span>Sheet</span>
                <ExternalLink className="h-3 w-3 text-slate-400" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Warning banner when viewing historical snapshot */}
      {!isLatestSnapshot && history.length > 0 && (
        <div className="border-t border-amber-200 bg-amber-50/90">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-amber-900 sm:px-6 lg:px-8">
            <span className="font-medium">
              Anda sedang melihat snapshot riwayat tanggal{' '}
              <strong>{activeSnapshot.updatedAtDisplay}</strong> (
              <span className="font-mono text-[11px]">{activeSnapshot.fileName}</span>
              ).
            </span>
            <button
              type="button"
              onClick={() => onSelectSnapshot(history[0].fileId)}
              className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-amber-700 cursor-pointer"
            >
              Kembali ke Data Terbaru
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
