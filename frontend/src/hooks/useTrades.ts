import { useEffect, useState } from 'react';
import { tradesApi } from '../api/client';

interface Trade {
  id: number;
  ticker: string;
  direction: 'buy' | 'sell';
  quantity: number;
  entry_price: number;
  exit_price?: number | null;
  fees: number;
  pnl?: number | null;
  opened_at: string;
  closed_at?: string | null;
  notes?: string | null;
  broker: string;
  external_id?: string | null;
}

interface TradeInput {
  ticker: string;
  direction: 'buy' | 'sell';
  quantity: number;
  entry_price: number;
  opened_at: string;
  notes?: string | null;
  broker: string;
  external_id?: string | null;
}

export function useTrades() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await tradesApi.list();
      setTrades(data);
    } catch (err: any) {
      setError(err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to load trades');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    tradesApi
      .list()
      .then((data) => {
        if (!cancelled) {
          setTrades(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to load trades');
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
  }, []);

  const createTrade = async (trade: TradeInput) => {
    const created = await tradesApi.create(trade);
    setTrades((prev) => [created, ...prev]);
    setError(null);
    return created;
  };

  const closeTrade = async (id: number, data: { exit_price: number; fees: number }) => {
    const updated = await tradesApi.close(id, data);
    setTrades((prev) => prev.map((t) => (t.id === id ? updated : t)));
    setError(null);
    return updated;
  };

  return { trades, loading, error, createTrade, closeTrade, reload: load };
}
