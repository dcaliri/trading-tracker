import axios from 'axios';

function getExpoConfig() {
  return (globalThis as any).expoConfig || (typeof window !== 'undefined' ? (window as any).__EXPO_CONFIG__ : undefined);
}

function resolveApiUrl() {
  const expoConfig = getExpoConfig();
  return (
    expoConfig?.extra?.apiUrl ||
    (typeof import.meta !== 'undefined' ? (import.meta as any).env?.VITE_PUBLIC_API_URL : undefined) ||
    'http://10.0.2.2:3000/api/v1'
  );
}

function resolveCableUrl() {
  const expoConfig = getExpoConfig();
  return (
    expoConfig?.extra?.cableUrl ||
    (typeof import.meta !== 'undefined' ? (import.meta as any).env?.VITE_PUBLIC_CABLE_URL : undefined) ||
    'ws://10.0.2.2:3000/cable'
  );
}

export const api = axios.create({ baseURL: '/__placeholder__' });

api.interceptors.request.use((config) => {
  config.baseURL = resolveApiUrl();
  const paramsStr = typeof config.params !== 'undefined' ? JSON.stringify(config.params).slice(0, 200) : 'none';
  console.log('[API REQUEST]', config.method?.toUpperCase(), config.baseURL + (config.url || ''), 'params:', paramsStr);
  return config;
});

api.interceptors.response.use(
  (response) => {
    const dataStr = typeof response.data !== 'undefined' ? JSON.stringify(response.data).slice(0, 200) : 'none';
    console.log('[API RESPONSE]', response.status, response.config.url, dataStr);
    return response;
  },
  (error) => {
    const data = error?.response?.data;
    let msg: string;
    if (data) {
      msg = typeof data === 'string' ? data : JSON.stringify(data);
    } else if (error?.message) {
      msg = error.message;
    } else {
      msg = 'Unknown error';
    }
    console.log('[API ERROR]', error.config?.url, error.response?.status, msg.slice(0, 300));
    return Promise.reject(error);
  }
);

console.log('[API] Using API_URL:', resolveApiUrl());
console.log('[API] Using CABLE_URL:', resolveCableUrl());

export const tradesApi = {
  list: () => api.get('/trades').then(r => r.data),
  create: (data: any) => api.post('/trades', { trade: data }).then(r => r.data),
  close: (id: number, data: any) => api.post(`/trades/${id}/close`, { trade: data }).then(r => r.data),
};

export const openPositionsApi = {
  list: () => api.get('/open_positions').then(r => r.data),
};

export const goalsApi = {
  list: () => api.get('/goals').then(r => r.data),
  create: (data: any) => api.post('/goals', { goal: data }).then(r => r.data),
};

export const dashboardApi = {
  pnls: (period = 'today', startDate?: string, endDate?: string) => {
    const params: Record<string, string> = { period };
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    return api.get('/dashboard/pnls', { params }).then(r => r.data);
  },
  dailyBreakdown: (startDate?: string, endDate?: string) => {
    const params: Record<string, string> = {};
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    return api.get('/dashboard/daily_breakdown', { params }).then(r => r.data);
  },
  equityCurve: (period = 'today', startDate?: string, endDate?: string) => {
    const params: Record<string, string> = { period };
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    return api.get('/dashboard/equity_curve', { params }).then(r => r.data);
  },
  bySymbol: (period = 'today', startDate?: string, endDate?: string) => {
    const params: Record<string, string> = { period };
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    return api.get('/dashboard/by_symbol', { params }).then(r => r.data);
  },
  closeAllPnl: (period = 'today', startDate?: string, endDate?: string) => {
    const params: Record<string, string> = { period };
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    return api.get('/dashboard/close_all_pnl', { params }).then(r => r.data);
  },
};

export const stocksApi = {
  quotes: (symbols: string[]) => api.get('/stocks/quotes', { params: { symbols: symbols.join(',') } }).then(r => r.data),
};

type MessageHandler = (data: any) => void;

class ActionCableClient {
  private socket: WebSocket | null = null;
  private subscriptions: Map<string, MessageHandler[]> = new Map();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  connect() {
    if (this.socket?.readyState === WebSocket.OPEN) return;

    this.socket = new WebSocket(resolveCableUrl());

    this.socket.onopen = () => {
      this.subscriptions.forEach((handlers, channel) => {
        this.subscribe(channel, handlers);
      });
    };

    this.socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'ping') return;

        const handlers = this.subscriptions.get(message.identifier || message.channel);
        if (handlers && message.message) {
          handlers.forEach((handler) => handler(message.message));
        }
      } catch (e) {
        // Ignore malformed messages
      }
    };

    this.socket.onclose = () => {
      this.scheduleReconnect();
    };

    this.socket.onerror = () => {
      this.scheduleReconnect();
    };
  }

  isConnected() {
    return this.socket?.readyState === WebSocket.OPEN;
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 3000);
  }

  subscribe(channel: string, handlers: MessageHandler[]) {
    this.subscriptions.set(channel, handlers);

    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          command: 'subscribe',
          identifier: JSON.stringify({ channel }),
        })
      );
    }
  }

  unsubscribe(channel: string) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(
        JSON.stringify({
          command: 'unsubscribe',
          identifier: JSON.stringify({ channel }),
        })
      );
    }

    this.subscriptions.delete(channel);
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.socket?.close();
    this.socket = null;
    this.subscriptions.clear();
  }
}

export const actionCable = new ActionCableClient();
