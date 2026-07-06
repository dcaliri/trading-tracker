import { useEffect, useState } from 'react';
import { actionCable, openPositionsApi } from '../api/client';

export interface OpenPosition {
  trade: {
    id: number;
    ticker: string;
    direction: 'buy' | 'sell';
    quantity: string;
    entry_price: string;
    fees: string;
    opened_at: string;
    closed_at?: string | null;
    notes?: string | null;
    broker: string;
    external_id?: string | null;
  };
  quote: {
    symbol: string;
    price: number | null;
    change: number | null;
    change_percent: number | null;
    previous_close: number | null;
    open: number | null;
    high: number | null;
    low: number | null;
    volume: number | null;
    timestamp: string | null;
  } | null;
  current_price: number | null;
  unrealized_pnl: number | null;
  unrealized_pnl_percent: number | null;
  recommendation: string | null;
}

export function useOpenPositions() {
  const [positions, setPositions] = useState<OpenPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalUnrealizedPnl, setTotalUnrealizedPnl] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await openPositionsApi.list();
      setPositions(data.positions || []);
      setTotalUnrealizedPnl(data.total_unrealized_pnl ?? null);
    } catch (err: any) {
      setError(err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to load open positions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    openPositionsApi
      .list()
      .then((data) => {
        if (!cancelled) {
          setPositions(data.positions || []);
          setTotalUnrealizedPnl(data.total_unrealized_pnl ?? null);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to load open positions');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    actionCable.subscribe('trades', [
      (_message: any) => {
        if (!cancelled) {
          load();
        }
      }
    ]);
    actionCable.connect();

    return () => {
      cancelled = true;
      actionCable.unsubscribe('trades');
    };
  }, []);

  return { positions, loading, error, totalUnrealizedPnl, reload: load };
}
