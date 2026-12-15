import { env } from '$env/dynamic/public';
import { supabase } from '$lib/supabase/client';
import { getErrorMessage } from '$shared/utils/errors';
import { isValidIsoDate, todayJakarta } from '$shared/utils/date';
import { mapDailyReportResponse } from './report';
import type { DailyReport } from './types';

const MOCK_DELAY_MS = 200;

function isMockMode(): boolean {
  return env.PUBLIC_USE_MOCK === 'true';
}

/** Ambil laporan harian untuk tanggal WIB (`YYYY-MM-DD`) lewat RPC `daily_report`. */
export async function getDailyReport(date: string): Promise<DailyReport> {
  const targetDate = isValidIsoDate(date) ? date : todayJakarta();

  if (isMockMode()) {
    const { buildMockDailyReport } = await import('./__fixtures__/report');
    await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
    return buildMockDailyReport(targetDate);
  }

  const { data, error } = await supabase.rpc('daily_report', { p_date: targetDate });
  if (error) throw new Error(getErrorMessage(error));
  return mapDailyReportResponse(data, targetDate);
}
