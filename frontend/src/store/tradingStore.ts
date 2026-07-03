import { create } from 'zustand';
import { tradesApi, actionCable } from '../api/client';

interface Trade {
  id: number;
  ticker: string;
  direction: 'buy' | 'sell';
  quantity: number;
  entry_price: number;
  exit_price?: number;
  pnl?: number;
  closed_at?: string;
}

interface TradingStore {
  trades: Trade[];
  loading: boolean;
  fetchTrades: () => Promise<void>;
  addTrade: (trade: any) => Promise<void>;
  closeTrade: (id: number, data: any) => Promise<void>;
  initRealtime: () => () => void;
}

export const useTradingStore = create<TradingStore>((set, get) => ({
  trades: [],
  loading: false,

  fetchTrades: async () => {
    set({ loading: true });
    try {
      const data = await tradesApi.list();
      set({ trades: data, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },

  addTrade: async (trade) => {
    const data = await tradesApi.create(trade);
    set({ trades: [data, ...get().trades] });
  },

  closeTrade: async (id, closeData) => {
    const data = await tradesApi.close(id, closeData);
    set({ trades: get().trades.map((t) => (t.id === id ? data : t)) });
  },

  initRealtime: () => {
    actionCable.subscribe('trades', [
      (message) => {
        if (!message || !message.event) return;

        switch (message.event) {
          case 'created':
            set({ trades: [message, ...get().trades] });
            break;
          case 'updated':
            set({ trades: get().trades.map((t) => (t.id === message.id ? message : t)) });
            break;
          case 'closed':
            set({ trades: get().trades.map((t) => (t.id === message.id ? message : t)) });
            break;
          case 'deleted':
            set({ trades: get().trades.filter((t) => t.id !== message.id) });
            break;
        }
      },
    ]);

    actionCable.connect();
    return () => {
      actionCable.unsubscribe('trades');
    };
  },
}));
