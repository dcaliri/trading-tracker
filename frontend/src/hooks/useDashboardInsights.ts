import { useEffect, useState } from 'react';
import { dashboardApi } from '../api/client';

export function useDashboardInsights(period: string, startDate?: string, endDate?: string) {
  const [equityCurve, setEquityCurve] = useState<any>(null);
  const [bySymbol, setBySymbol] = useState<any>(null);
  const [closeAll, setCloseAll] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      dashboardApi.equityCurve(period, startDate, endDate),
      dashboardApi.bySymbol(period, startDate, endDate),
      dashboardApi.closeAllPnl(period, startDate, endDate),
    ])
      .then(([ec, bs, ca]) => {
        if (cancelled) return;
        setEquityCurve(ec);
        setBySymbol(bs);
        setCloseAll(ca);
        setError(null);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.response?.data?.errors?.join(', ') ?? err?.message ?? 'Failed to load insights');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [period, startDate, endDate]);

  return { equityCurve, bySymbol, closeAll, loading, error };
}
