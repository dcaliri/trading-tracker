import { useEffect, useRef, useState } from 'react';
import { actionCable, stocksApi } from '../api/client';

export interface RealtimeQuote {
  symbol: string;
  price: number | null;
  change: number | null;
  change_percent: number | null;
  timestamp: string | null;
}

/**
 * Subscribes to the ActionCable `quotes` stream for live price ticks.
 * Falls back to the 15s REST poller when the socket is disconnected.
 */
export function useRealtimeQuotes(symbols: string[], intervalMs = 15000) {
  const [quotes, setQuotes] = useState<Record<string, RealtimeQuote>>({});
  const [live, setLive] = useState(false);
  const symbolsKey = symbols.join(',');
  const socketRef = useRef<boolean>(false);

  useEffect(() => {
    if (symbols.length === 0) {
      setQuotes({});
      return;
    }

    let cancelled = false;
    const handler = (message: any) => {
      if (!message || !message.symbol) return;
      setQuotes((prev) => ({
        ...prev,
        [message.symbol]: {
          symbol: message.symbol,
          price: message.price ?? null,
          change: message.change ?? null,
          change_percent: message.change_percent ?? null,
          timestamp: message.timestamp ?? null,
        },
      }));
    };

    actionCable.subscribe('quotes', [handler]);
    socketRef.current = true;
    setLive(true);

    const restLoad = async () => {
      if (cancelled || symbols.length === 0) return;
      try {
        const data = await stocksApi.quotes(symbols);
        const next: Record<string, RealtimeQuote> = {};
        for (const q of data as any[]) {
          next[q.symbol] = {
            symbol: q.symbol,
            price: q.price ?? null,
            change: q.change ?? null,
            change_percent: q.change_percent ?? null,
            timestamp: q.timestamp ?? null,
          };
        }
        if (!cancelled) setQuotes((prev) => ({ ...prev, ...next }));
      } catch {
        // keep prior quotes on error
      }
    };

    const timer = setInterval(restLoad, intervalMs);
    restLoad();

    const healthTimer = setInterval(() => {
      setLive(socketRef.current && actionCable.isConnected());
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
      clearInterval(healthTimer);
      actionCable.unsubscribe('quotes');
    };
  }, [symbolsKey, intervalMs]);

  return { quotes, live };
}
