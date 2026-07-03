import { useEffect, useState } from 'react';
import { stocksApi } from '../api/client';

export interface StockQuote {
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
}

export function useStockQuotes(symbols: string[], intervalMs = 15000) {
  const [quotes, setQuotes] = useState<StockQuote[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (symbols.length === 0) {
      setQuotes([]);
      return;
    }

    setLoading(true);

    try {
      const data = await stocksApi.quotes(symbols);
      setQuotes(data as StockQuote[]);
    } catch {
      // keep previous quotes on error for graceful degradation
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    return () => {};
  }, [symbols.join(',')]);

  useEffect(() => {
    if (symbols.length === 0) return;
    const timer = setInterval(load, intervalMs);
    return () => clearInterval(timer);
  }, [symbols.join(','), intervalMs]);

  return { quotes, loading, reload: load };
}
