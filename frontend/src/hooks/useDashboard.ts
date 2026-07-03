import { useCallback, useEffect, useState } from 'react';
import { dashboardApi } from '../api/client';

export function useDashboard(period = 'today') {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (startDate?: string, endDate?: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await dashboardApi.pnls(period, startDate, endDate);
      setData(result);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.errors?.join(', ') ?? err?.message ?? 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    dashboardApi
      .pnls(period)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.response?.data?.errors?.join(', ') ?? err?.message ?? 'Failed to load dashboard');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  useEffect(() => {
    const timer = setInterval(() => {
      load();
    }, 10000);
    return () => clearInterval(timer);
  }, [period, load]);

  return { data, loading, error, reload: load };
}
