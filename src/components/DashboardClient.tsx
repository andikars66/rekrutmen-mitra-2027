'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react';
import type { DashboardPayload } from '@/lib/types';
import { DashboardHeader } from './DashboardHeader';
import { HistorySection } from './HistorySection';
import { KecamatanSection } from './KecamatanSection';
import { KpiSection } from './KpiSection';
import { MitraTableSection } from './MitraTableSection';

interface DashboardClientProps {
  initialData: DashboardPayload | null;
  initialError: string | null;
}

export function DashboardClient({
  initialData,
  initialError,
}: DashboardClientProps) {
  const [data, setData] = useState<DashboardPayload | null>(initialData);
  const [error, setError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);
  const [autoRefreshSec, setAutoRefreshSec] = useState(0);

  // Shared cross-filter states
  const [selectedKecamatan, setSelectedKecamatan] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const activeFileIdRef = useRef<string | undefined>(
    initialData?.selectedFileId
  );
  useEffect(() => {
    activeFileIdRef.current = data?.selectedFileId;
  }, [data?.selectedFileId]);

  const fetchDashboard = useCallback(
    async (opts?: { fileId?: string; forceRefresh?: boolean }) => {
      setIsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (opts?.fileId) params.set('fileId', opts.fileId);
        if (opts?.forceRefresh) params.set('refresh', '1');
        const qs = params.toString();
        const res = await fetch(`/api/dashboard${qs ? `?${qs}` : ''}`, {
          cache: 'no-store',
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.error || `HTTP ${res.status}`);
        }
        setData(json as DashboardPayload);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Gagal memuat data dashboard. Silakan coba lagi.';
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Initial client fetch fallback if SSR returned null
  useEffect(() => {
    if (!initialData && !initialError) {
      fetchDashboard();
    }
  }, [initialData, initialError, fetchDashboard]);

  // Auto-refresh interval
  useEffect(() => {
    if (autoRefreshSec <= 0) return;
    const id = window.setInterval(() => {
      const viewingLatest = data?.isLatestSnapshot ?? true;
      fetchDashboard({
        fileId: viewingLatest ? undefined : activeFileIdRef.current,
        forceRefresh: true,
      });
    }, autoRefreshSec * 1000);
    return () => window.clearInterval(id);
  }, [autoRefreshSec, data?.isLatestSnapshot, fetchDashboard]);

  const handleSelectSnapshot = useCallback(
    (fileId: string) => {
      fetchDashboard({ fileId, forceRefresh: false });
    },
    [fetchDashboard]
  );

  const handleRefresh = useCallback(() => {
    const viewingLatest = data?.isLatestSnapshot ?? true;
    fetchDashboard({
      fileId: viewingLatest ? undefined : activeFileIdRef.current,
      forceRefresh: true,
    });
  }, [data?.isLatestSnapshot, fetchDashboard]);

  const handleQuickStatusFilter = useCallback((status: string) => {
    setSelectedStatus((prev) => (prev === status && status !== 'all' ? 'all' : status));
    const el = document.getElementById('daftar-mitra');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          {error ? (
            <>
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h1 className="mt-4 text-base font-bold text-slate-900">
                Gagal Memuat Data Dashboard
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {error}
              </p>
              <button
                type="button"
                onClick={() => fetchDashboard({ forceRefresh: true })}
                disabled={isLoading}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0B3D91] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00529B] disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
                />
                <span>{isLoading ? 'Mencoba lagi...' : 'Coba Muat Ulang'}</span>
              </button>
            </>
          ) : (
            <div className="space-y-3 py-4">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#0B3D91]" />
              <p className="text-sm font-semibold text-slate-700">
                Mengambil data terbaru dari Google Drive & Sheets...
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <DashboardHeader
        namaSatker={data.meta.namaSatker}
        activeSnapshot={data.activeSnapshot}
        history={data.history}
        selectedFileId={data.selectedFileId}
        isLatestSnapshot={data.isLatestSnapshot}
        isLoading={isLoading}
        autoRefreshSec={autoRefreshSec}
        driveFolderUrl={data.meta.driveFolderUrl}
        spreadsheetUrl={data.meta.spreadsheetUrl}
        onSelectSnapshot={handleSelectSnapshot}
        onRefresh={handleRefresh}
        onChangeAutoRefresh={setAutoRefreshSec}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <span className="flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Pembaruan gagal: {error}</span>
            </span>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        )}

        <KpiSection
          targetKuota={data.targetKuota}
          summary={data.summary}
          totalDriveFiles={data.meta.totalDriveFiles}
          kecamatanCount={data.kecamatanStats.length}
          activeStatusFilter={selectedStatus}
          onQuickStatusFilter={handleQuickStatusFilter}
        />

        <KecamatanSection
          stats={data.kecamatanStats}
          targetKuota={data.targetKuota}
          selectedKecamatan={selectedKecamatan}
          onSelectKecamatan={setSelectedKecamatan}
        />

        <HistorySection
          history={data.history}
          targetKuota={data.targetKuota}
          selectedFileId={data.selectedFileId}
          totalDriveFiles={data.meta.totalDriveFiles}
          onSelectSnapshot={handleSelectSnapshot}
        />

        <MitraTableSection
          records={data.records}
          cancelledRecords={data.cancelledRecords}
          kecamatans={data.filterOptions.kecamatans}
          batasResponList={data.filterOptions.batasResponList}
          selectedKecamatan={selectedKecamatan}
          selectedStatus={selectedStatus}
          onChangeKecamatan={setSelectedKecamatan}
          onChangeStatus={setSelectedStatus}
        />
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <strong className="text-slate-700">
              BPS Kabupaten Lombok Tengah [5202]
            </strong>{' '}
            — Monitoring Penerimaan Mitra Statistik 2027 (Jalur Prestasi). Data
            disinkronkan otomatis dari Google Drive & Google Sheets.
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[10px] text-slate-400">
              File: {data.activeSnapshot.fileName}
            </span>
            <a
              href={data.meta.driveFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#00529B] hover:underline"
            >
              Drive <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={data.meta.spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#00529B] hover:underline"
            >
              Sheet <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
