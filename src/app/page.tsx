import { DashboardClient } from '@/components/DashboardClient';
import { getDashboardData } from '@/lib/dashboard-service';
import type { DashboardPayload } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let initialData: DashboardPayload | null = null;
  let initialError: string | null = null;

  try {
    initialData = await getDashboardData();
  } catch (err) {
    initialError =
      err instanceof Error
        ? err.message
        : 'Gagal mengambil data awal dari Google Drive / Sheets.';
  }

  return <DashboardClient initialData={initialData} initialError={initialError} />;
}
