'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { DashboardPayload } from '@/lib/types';
import { DashboardHeader, type DashboardTab } from './DashboardHeader';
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
  const [activeTab, setActiveTab] = useState<DashboardTab>('dashboard');

  // Shared cross-filter states
  const [selectedKecamatan, setSelectedKecamatan] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');

  const fetchDashboard = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const url = forceRefresh ? '/api/dashboard?refresh=1' : '/api/dashboard';
      const res = await fetch(url, { cache: 'no-store' });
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
  }, []);

  // Initial client fetch fallback if SSR returned null
  useEffect(() => {
    if (!initialData && !initialError) {
      fetchDashboard(false);
    }
  }, [initialData, initialError, fetchDashboard]);

  // Auto-refresh interval
  useEffect(() => {
    if (autoRefreshSec <= 0) return;
    const id = window.setInterval(() => {
      fetchDashboard(true);
    }, autoRefreshSec * 1000);
    return () => window.clearInterval(id);
  }, [autoRefreshSec, fetchDashboard]);

  const handleRefresh = useCallback(() => {
    fetchDashboard(true);
  }, [fetchDashboard]);

  const handleChangeTab = useCallback((tab: DashboardTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuickStatusFilter = useCallback((status: string) => {
    setSelectedStatus(status);
    setActiveTab('mitra');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectKecamatanFromDashboard = useCallback((kecamatan: string) => {
    setSelectedKecamatan(kecamatan);
    if (kecamatan) {
      setActiveTab('mitra');
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
                onClick={() => fetchDashboard(true)}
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
                Memuat data...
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
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        totalMitraCount={data.summary.undanganTerkirim}
        updatedAtDisplay={data.activeSnapshot.updatedAtDisplay}
        isLoading={isLoading}
        autoRefreshSec={autoRefreshSec}
        onRefresh={handleRefresh}
        onChangeAutoRefresh={setAutoRefreshSec}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-8">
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

        {activeTab === 'dashboard' ? (
          <>
            <KpiSection
              targetKuota={data.targetKuota}
              summary={data.summary}
              onQuickStatusFilter={handleQuickStatusFilter}
            />

            <KecamatanSection
              stats={data.kecamatanStats}
              targetKuota={data.targetKuota}
              selectedKecamatan={selectedKecamatan}
              onSelectKecamatan={handleSelectKecamatanFromDashboard}
              onClearKecamatan={() => setSelectedKecamatan('')}
            />
          </>
        ) : (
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
        )}
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <p className="text-xs text-slate-500 text-justify [text-align-last:center]">
            BPS Kabupaten Lombok Tengah [5202] — Monitoring Penerimaan Mitra Statistik 2027 (Jalur Prestasi)
          </p>
        </div>
      </footer>
    </div>
  );
}
