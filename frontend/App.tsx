import { FormEvent, CSSProperties, useMemo, useState } from 'react';
import { useDashboard } from './src/hooks/useDashboard';
import { useGoals } from './src/hooks/useGoals';
import { useStockQuotes, type StockQuote } from './src/hooks/useStockQuotes';
import { useTrades } from './src/hooks/useTrades';
import { useOpenPositions } from './src/hooks/useOpenPositions';
import { useDashboardInsights } from './src/hooks/useDashboardInsights';
import { useRealtimeQuotes } from './src/hooks/useRealtimeQuotes';
import { formatCurrency, formatDuration, formatPnl, formatPercent, formatPrice } from './src/utils/formatters';

type Tab = 'dashboard' | 'trades' | 'goals' | 'open_positions';
type Direction = 'buy' | 'sell';
type PeriodType = 'daily' | 'weekly' | 'monthly';
type DashboardPeriod = 'today' | 'week' | 'month' | '30d';

interface Trade {
  id: number;
  ticker: string;
  direction: Direction;
  quantity: number | string;
  entry_price: number | string;
  exit_price?: number | string | null;
  fees: number | string;
  pnl?: number | string | null;
  opened_at: string;
  closed_at?: string | null;
  notes?: string | null;
  broker: string;
  external_id?: string | null;
}

interface GoalProgress {
  goal_id: number;
  period_type: PeriodType;
  target_pnl: number;
  actual_pnl: number;
  progress_percentage: number;
  time_elapsed_percentage: number;
  expected_progress: number;
  pace_pnl: number;
  status: string;
  signal: string;
  achieved: boolean;
}

interface DashboardData {
  period: DashboardPeriod;
  start_date: string;
  end_date: string;
  total_pnl: number;
  trade_count: number;
  win_rate: number;
  open_positions: number;
  closed_trades: Trade[];
  goals: GoalProgress[];
}

const periods = (): DashboardPeriod[] => ['today', 'week', 'month', '30d'];

const periodLabel = (period: DashboardPeriod): string => {
  switch (period) {
    case 'today':
      return 'Today';
    case 'week':
      return 'Week';
    case 'month':
      return 'Month';
    case '30d':
      return '30 days';
  }
};

interface TradeFormState {
  ticker: string;
  direction: Direction;
  quantity: string;
  entry_price: string;
  opened_at: string;
  notes: string;
  broker: string;
  external_id: string;
}

interface CloseFormState {
  exit_price: string;
  fees: string;
}

interface GoalFormState {
  period_type: PeriodType;
  target_pnl: string;
  start_date: string;
  end_date: string;
}

const emptyTradeForm: TradeFormState = {
  ticker: '',
  direction: 'buy',
  quantity: '',
  entry_price: '',
  opened_at: toDateTimeLocalValue(new Date().toISOString()),
  notes: '',
  broker: 'IBKR',
  external_id: '',
};

const emptyCloseForm: CloseFormState = {
  exit_price: '',
  fees: '0',
};

const emptyGoalForm: GoalFormState = {
  period_type: 'daily',
  target_pnl: '',
  start_date: toDateInputValue(new Date()),
  end_date: toDateInputValue(new Date()),
};

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [period, setPeriod] = useState<DashboardPeriod>('today');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [tradeForm, setTradeForm] = useState<TradeFormState>(emptyTradeForm);
  const [closingTradeId, setClosingTradeId] = useState<number | null>(null);
  const [closeForm, setCloseForm] = useState<CloseFormState>(emptyCloseForm);
  const [goalForm, setGoalForm] = useState<GoalFormState>(emptyGoalForm);

  const dashboard = useDashboard(period);
  const trades = useTrades();
  const goals = useGoals();
  const openPositions = useOpenPositions();

  const openTrades = useMemo(() => trades.trades.filter((trade) => !trade.closed_at), [trades.trades]);
  const closedTrades = useMemo(() => trades.trades.filter((trade) => trade.closed_at), [trades.trades]);

  const handleTradeSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!tradeForm.ticker || !tradeForm.broker || !tradeForm.quantity || !tradeForm.entry_price || !tradeForm.opened_at) {
      return;
    }

    const quantity = Number(tradeForm.quantity);
    const entryPrice = Number(tradeForm.entry_price);
    const openedAt = new Date(tradeForm.opened_at);

    if (quantity <= 0 || entryPrice <= 0 || Number.isNaN(openedAt.getTime())) {
      return;
    }

    await trades.createTrade({
      ticker: tradeForm.ticker,
      direction: tradeForm.direction,
      quantity,
      entry_price: entryPrice,
      opened_at: openedAt.toISOString(),
      notes: tradeForm.notes || null,
      broker: tradeForm.broker,
      external_id: tradeForm.external_id || null,
    });

    setTradeForm({ ...emptyTradeForm, opened_at: toDateTimeLocalValue(new Date().toISOString()) });
  };

  const startClosingTrade = (trade: Trade) => {
    setClosingTradeId(trade.id);
    setCloseForm({ ...emptyCloseForm, exit_price: trade.exit_price ? String(trade.exit_price) : '' });
  };

  const handleCloseSubmit = async (event: FormEvent<HTMLFormElement>, trade: Trade) => {
    event.preventDefault();

    if (!closeForm.exit_price) {
      return;
    }

    const exitPrice = Number(closeForm.exit_price);
    const fees = Number(closeForm.fees || 0);

    if (exitPrice <= 0 || fees < 0) {
      return;
    }

    await trades.closeTrade(trade.id, { exit_price: exitPrice, fees });
    setClosingTradeId(null);
    setCloseForm(emptyCloseForm);
  };

  const handleGoalSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!goalForm.target_pnl || !goalForm.start_date || !goalForm.end_date) {
      return;
    }

    const targetPnl = Number(goalForm.target_pnl);

    if (Number.isNaN(targetPnl)) {
      return;
    }

    await goals.createGoal({
      period_type: goalForm.period_type,
      target_pnl: targetPnl,
      start_date: goalForm.start_date,
      end_date: goalForm.end_date,
    });

    setGoalForm({ ...emptyGoalForm, start_date: toDateInputValue(new Date()), end_date: toDateInputValue(new Date()) });
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>Trading Tracker</p>
          <h1 style={styles.title}>Track trades, goals, and performance</h1>
        </div>
        <button style={styles.secondaryButton} onClick={() => trades.reload()} disabled={trades.loading}>Refresh trades</button>
      </header>

      <nav style={styles.tabs} aria-label="Primary navigation">
        {(['dashboard', 'open_positions', 'trades', 'goals'] as Tab[]).map((item) => (
          <button
            key={item}
            style={{ ...styles.tab, ...(tab === item ? styles.activeTab : {}) }}
            onClick={() => setTab(item)}
          >
            {item[0].toUpperCase() + item.slice(1).replace('_', ' ')}
          </button>
        ))}
      </nav>

      {tab === 'dashboard' && (
        <DashboardPanel
          dashboard={dashboard.data}
          loading={dashboard.loading}
          error={dashboard.error}
          period={period}
          onPeriodChange={setPeriod}
          onReload={() => dashboard.reload(startDate, endDate)}
          closedTrades={dashboard.data?.closed_trades || []}
          openPositions={openTrades}
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
        />
      )}

      {tab === 'open_positions' && (
        <OpenPositionsPage positions={openPositions} onReload={openPositions.reload} />
      )}

      {tab === 'trades' && (
        <div style={styles.gridTwo}>
          <section style={styles.card}>
            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Add trade</h2>
                <p style={styles.sectionDescription}>Create a new open position.</p>
              </div>
            </div>

            {trades.error && <ErrorState message={trades.error} />}

            <form onSubmit={handleTradeSubmit} style={styles.form}>
              <div style={styles.formGrid}>
                <label style={styles.field}>
                  <span>Ticker</span>
                  <input value={tradeForm.ticker} onChange={(event) => setTradeForm({ ...tradeForm, ticker: event.target.value.toUpperCase() })} placeholder="AAPL" required />
                </label>

                <label style={styles.field}>
                  <span>Direction</span>
                  <select value={tradeForm.direction} onChange={(event) => setTradeForm({ ...tradeForm, direction: event.target.value as Direction })}>
                    <option value="buy">Buy</option>
                    <option value="sell">Sell</option>
                  </select>
                </label>

                <label style={styles.field}>
                  <span>Quantity</span>
                  <input type="number" min="0.000001" step="any" value={tradeForm.quantity} onChange={(event) => setTradeForm({ ...tradeForm, quantity: event.target.value })} required />
                </label>

                <label style={styles.field}>
                  <span>Entry price</span>
                  <input type="number" min="0.0001" step="0.0001" value={tradeForm.entry_price} onChange={(event) => setTradeForm({ ...tradeForm, entry_price: event.target.value })} required />
                </label>

                <label style={styles.field}>
                  <span>Opened at</span>
                  <input type="datetime-local" value={tradeForm.opened_at} onChange={(event) => setTradeForm({ ...tradeForm, opened_at: event.target.value })} required />
                </label>

                <label style={styles.field}>
                  <span>Broker</span>
                  <input value={tradeForm.broker} onChange={(event) => setTradeForm({ ...tradeForm, broker: event.target.value })} placeholder="Interactive Brokers" required />
                </label>
              </div>

              <label style={styles.field}>
                <span>External ID</span>
                <input value={tradeForm.external_id} onChange={(event) => setTradeForm({ ...tradeForm, external_id: event.target.value })} placeholder="Optional" />
              </label>

              <label style={styles.field}>
                <span>Notes</span>
                <textarea value={tradeForm.notes} onChange={(event) => setTradeForm({ ...tradeForm, notes: event.target.value })} rows={4} placeholder="Optional trade notes" />
              </label>

              <button style={styles.primaryButton} type="submit" disabled={trades.loading}>
                {trades.loading ? 'Saving...' : 'Create trade'}
              </button>
            </form>
          </section>

          <section style={styles.card}>
            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Open positions</h2>
                <p style={styles.sectionDescription}>{openTrades.length} active trade{openTrades.length === 1 ? '' : 's'}</p>
              </div>
            </div>

            {openTrades.length === 0 ? (
              <EmptyState message="No open positions yet." />
            ) : (
              <div style={styles.stack}>
                {openTrades.map((trade) => (
                  <article key={trade.id} style={styles.tradeCard}>
                    <div style={styles.tradeTopline}>
                      <div>
                        <h3 style={styles.tradeTicker}>{trade.ticker}</h3>
                        <p style={styles.muted}>{trade.broker}{trade.external_id ? ` · ${trade.external_id}` : ''}</p>
                      </div>
                      <span style={trade.direction === 'buy' ? styles.buyBadge : styles.sellBadge}>{trade.direction.toUpperCase()}</span>
                    </div>

                    <div style={styles.metricRow}>
                      <Metric label="Quantity" value={String(trade.quantity)} />
                      <Metric label="Entry" value={formatPrice(trade.entry_price)} />
                      <Metric label="Opened" value={formatDateTime(trade.opened_at)} compact />
                    </div>

                    {closingTradeId === trade.id ? (
                      <form onSubmit={(event) => handleCloseSubmit(event, trade)} style={styles.closeForm}>
                        <label style={styles.inlineField}>
                          <span>Exit price</span>
                          <input type="number" min="0.0001" step="0.0001" value={closeForm.exit_price} onChange={(event) => setCloseForm({ ...closeForm, exit_price: event.target.value })} required />
                        </label>
                        <label style={styles.inlineField}>
                          <span>Fees</span>
                          <input type="number" min="0" step="0.01" value={closeForm.fees} onChange={(event) => setCloseForm({ ...closeForm, fees: event.target.value })} />
                        </label>
                        <button style={styles.primaryButton} type="submit">Close</button>
                        <button style={styles.ghostButton} type="button" onClick={() => setClosingTradeId(null)}>Cancel</button>
                      </form>
                    ) : (
                      <button style={styles.secondaryButton} type="button" onClick={() => startClosingTrade(trade)}>
                        Close position
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section style={{ ...styles.card, gridColumn: '1 / -1' }}>
            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Closed trades</h2>
                <p style={styles.sectionDescription}>{closedTrades.length} completed trade{closedTrades.length === 1 ? '' : 's'}</p>
              </div>
            </div>

            {closedTrades.length === 0 ? (
              <EmptyState message="No closed trades yet." />
            ) : (
              <div style={styles.tableWrapper}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.tableHead}>Ticker</th>
                      <th style={styles.tableHead}>Direction</th>
                      <th style={styles.tableHead}>Qty</th>
                      <th style={styles.tableHead}>Entry</th>
                      <th style={styles.tableHead}>Exit</th>
                      <th style={styles.tableHead}>Fees</th>
                      <th style={styles.tableHead}>P/L</th>
                      <th style={styles.tableHead}>Closed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {closedTrades.map((trade) => (
                      <tr key={trade.id}>
                        <td style={styles.tableCell}><strong>{trade.ticker}</strong></td>
                        <td style={styles.tableCell}><span style={trade.direction === 'buy' ? styles.buyText : styles.sellText}>{trade.direction.toUpperCase()}</span></td>
                        <td style={styles.tableCell}>{trade.quantity}</td>
                        <td style={styles.tableCell}>{formatPrice(trade.entry_price)}</td>
                        <td style={styles.tableCell}>{formatPrice(trade.exit_price)}</td>
                        <td style={styles.tableCell}>{formatCurrency(trade.fees)}</td>
                        <td style={styles.tableCell}><strong style={{ color: Number(trade.pnl || 0) >= 0 ? '#16a34a' : '#dc2626' }}>{formatPnl(trade.pnl)}</strong></td>
                        <td style={styles.tableCell}>{formatDateTime(trade.closed_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'goals' && (
        <div style={styles.gridTwo}>
          <section style={styles.card}>
            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Create goal</h2>
                <p style={styles.sectionDescription}>Set a target for a trading period.</p>
              </div>
            </div>

            {goals.error && <ErrorState message={goals.error} />}

            <form onSubmit={handleGoalSubmit} style={styles.form}>
              <label style={styles.field}>
                <span>Period type</span>
                <select value={goalForm.period_type} onChange={(event) => setGoalForm({ ...goalForm, period_type: event.target.value as PeriodType })}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>

              <label style={styles.field}>
                <span>Target P/L</span>
                <input type="number" step="0.01" value={goalForm.target_pnl} onChange={(event) => setGoalForm({ ...goalForm, target_pnl: event.target.value })} required />
              </label>

              <label style={styles.field}>
                <span>Start date</span>
                <input type="date" value={goalForm.start_date} onChange={(event) => setGoalForm({ ...goalForm, start_date: event.target.value })} required />
              </label>

              <label style={styles.field}>
                <span>End date</span>
                <input type="date" value={goalForm.end_date} onChange={(event) => setGoalForm({ ...goalForm, end_date: event.target.value })} required />
              </label>

              <button style={styles.primaryButton} type="submit" disabled={goals.loading}>
                {goals.loading ? 'Saving...' : 'Create goal'}
              </button>
            </form>
          </section>

          <section style={styles.card}>
            <div style={styles.sectionHeader}>
              <div>
                <h2 style={styles.sectionTitle}>Goals</h2>
                <p style={styles.sectionDescription}>{goals.goals.length} saved goal{goals.goals.length === 1 ? '' : 's'}</p>
              </div>
            </div>

            {goals.goals.length === 0 ? (
              <EmptyState message="No goals yet." />
            ) : (
              <div style={styles.stack}>
                {goals.goals.map((goal) => {
                  const progress = (dashboard.data?.goals as GoalProgress[] | undefined)?.find((item: GoalProgress) => item.goal_id === goal.id);
                  return (
                    <article key={goal.id} style={styles.goalCard}>
                      <div style={styles.tradeTopline}>
                        <div>
                          <h3 style={styles.tradeTicker}>{goal.period_type[0].toUpperCase() + goal.period_type.slice(1)} goal</h3>
                          <p style={styles.muted}>{formatDate(goal.start_date)} – {formatDate(goal.end_date)}</p>
                        </div>
                        <span style={progress?.achieved ? styles.achievedBadge : styles.pendingBadge}>
                          {progress?.achieved ? 'Achieved' : 'In progress'}
                        </span>
                      </div>

                      <div style={styles.goalSummary}>
                        <Metric label="Target" value={formatCurrency(goal.target_pnl)} />
                        <Metric label="Actual" value={formatCurrency(progress?.actual_pnl ?? 0)} />
                        <Metric label="Progress" value={`${Math.round(progress?.progress_percentage ?? 0)}%`} />
                      </div>

                      <div style={styles.progressBar}>
                        <div style={{ ...styles.progressFill, width: `${Math.min(progress?.progress_percentage ?? 0, 100)}%`, background: progress?.achieved ? '#16a34a' : '#2563eb' }} />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function DashboardPanel({
  dashboard,
  loading,
  error,
  period,
  onPeriodChange,
  onReload,
  closedTrades,
  openPositions,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
}: {
  dashboard: DashboardData | null;
  loading: boolean;
  error: string | null;
  period: DashboardPeriod;
  onPeriodChange: (period: DashboardPeriod) => void;
  onReload: () => void;
  closedTrades: Trade[];
  openPositions: Trade[];
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
}) {
  const openTickers = useMemo(() => openPositions.map((trade) => trade.ticker), [openPositions]);
  const { quotes } = useStockQuotes(openTickers, 15000);
  const quoteMap = useMemo(() => {
    const map = new Map<string, StockQuote>();
    for (const quote of quotes) {
      map.set(quote.symbol, quote);
    }
    return map;
  }, [quotes]);

  const daily = useMemo(() => {
    if (!dashboard?.start_date || !dashboard?.end_date) return [];
    const start = new Date(dashboard.start_date);
    const end = new Date(dashboard.end_date);
    const tradeMap = new Map<string, { pnl: number; trade_count: number; win_count: number }>();
    for (const trade of closedTrades) {
      const dateKey = (trade.closed_at || trade.opened_at).slice(0, 10);
      const existing = tradeMap.get(dateKey) || { pnl: 0, trade_count: 0, win_count: 0 };
      existing.pnl += Number(trade.pnl || 0);
      existing.trade_count += 1;
      if (Number(trade.pnl || 0) > 0) existing.win_count += 1;
      tradeMap.set(dateKey, existing);
    }
    const result: { date: string; pnl: number; trade_count: number; win_count: number }[] = [];
    const current = new Date(start);
    while (current <= end) {
      const key = current.toISOString().slice(0, 10);
      result.push({
        date: key,
        ...(tradeMap.get(key) || { pnl: 0, trade_count: 0, win_count: 0 })
      });
      current.setDate(current.getDate() + 1);
    }
    return result;
  }, [closedTrades, dashboard?.start_date, dashboard?.end_date]);

  const insights = useDashboardInsights(period, startDate || undefined, endDate || undefined);
  const { quotes: realtimeQuotes, live: quotesLive } = useRealtimeQuotes(openTickers);
  const realtimeQuoteMap = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const q of Object.values(realtimeQuotes)) {
      map.set(q.symbol, q.price);
    }
    return map;
  }, [realtimeQuotes]);

  const handleApplyDateRange = () => {
    onReload();
  };

  const handleClearDateRange = () => {
    onStartDateChange('');
    onEndDateChange('');
    onPeriodChange('today');
  };

  return (
    <section style={styles.card}>
      <div style={styles.sectionHeader}>
        <div>
          <h2 style={styles.sectionTitle}>Dashboard</h2>
          <p style={styles.sectionDescription}>Performance for the selected period.</p>
        </div>
        <div style={styles.periodButtons}>
          {(periods()).map((item) => (
            <button
              key={item}
              style={{ ...styles.periodButton, ...(period === item ? styles.activePeriodButton : {}) }}
              onClick={() => onPeriodChange(item)}
            >
              {periodLabel(item)}
            </button>
          ))}
          <input
            type="date"
            value={startDate}
            onChange={(event) => onStartDateChange(event.target.value)}
            style={styles.dateInput}
            placeholder="Start date"
          />
          <input
            type="date"
            value={endDate}
            onChange={(event) => onEndDateChange(event.target.value)}
            style={styles.dateInput}
            placeholder="End date"
          />
          {(startDate || endDate) && (
            <button style={styles.ghostButton} type="button" onClick={handleClearDateRange}>Clear</button>
          )}
          <button style={styles.secondaryButton} type="button" onClick={handleApplyDateRange}>Apply</button>
          <button style={styles.secondaryButton} type="button" onClick={onReload}>Reload</button>
        </div>
      </div>

      {loading && <EmptyState message="Loading dashboard..." />}

      {error && <ErrorState message={error} />}

      {!loading && !error && dashboard && (
        <>
          <div style={styles.metricsGrid}>
            <MetricCard label="Total P/L" value={formatPnl(dashboard.total_pnl)} tone={dashboard.total_pnl >= 0 ? 'positive' : 'negative'} />
            <MetricCard label="Trades" value={String(dashboard.trade_count)} />
            <MetricCard label="Win rate" value={`${dashboard.win_rate}%`} />
            <MetricCard label="Open positions" value={String(dashboard.open_positions)} />
            <MetricCard
              label="Unrealized P/L"
              value={formatPnl(
                openPositions.reduce((sum, trade) => {
                  const quote = quoteMap.get(trade.ticker);
                  const price = Number(quote?.price ?? trade.entry_price);
                  const quantity = Number(trade.quantity);
                  const entry = Number(trade.entry_price);
                  const fees = Number(trade.fees || 0);
                  const multiplier = trade.direction === 'sell' ? -1 : 1;
                  return sum + (price - entry) * quantity * multiplier - fees;
                }, 0)
              )}
              tone={
                openPositions.reduce((sum, trade) => {
                  const quote = quoteMap.get(trade.ticker);
                  const price = Number(quote?.price ?? trade.entry_price);
                  const quantity = Number(trade.quantity);
                  const entry = Number(trade.entry_price);
                  const fees = Number(trade.fees || 0);
                  const multiplier = trade.direction === 'sell' ? -1 : 1;
                  return sum + (price - entry) * quantity * multiplier - fees;
                }, 0) >= 0
                  ? 'positive'
                  : 'negative'
              }
            />
          </div>

          {openPositions.length > 0 && (
            <div style={styles.sectionHeader}>
              <div>
                <h3 style={styles.sectionTitle}>Open positions</h3>
                <p style={styles.sectionDescription}>Live prices update every 15 seconds.</p>
              </div>
            </div>
          )}

          {openPositions.length > 0 && (
            <div style={{ ...styles.tableWrapper, marginBottom: 24 }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.tableHead}>Ticker</th>
                    <th style={styles.tableHead}>Direction</th>
                    <th style={styles.tableHead}>Qty</th>
                    <th style={styles.tableHead}>Entry</th>
                    <th style={styles.tableHead}>Current</th>
                    <th style={styles.tableHead}>Unrealized P/L</th>
                    <th style={styles.tableHead}>Time Open</th>
                  </tr>
                </thead>
                <tbody>
                  {openPositions.map((trade) => {
                    const quote = quoteMap.get(trade.ticker);
                    const currentPrice = Number(quote?.price ?? trade.entry_price);
                    const quantity = Number(trade.quantity);
                    const entry = Number(trade.entry_price);
                    const fees = Number(trade.fees || 0);
                    const multiplier = trade.direction === 'sell' ? -1 : 1;
                    const unrealized = (currentPrice - entry) * quantity * multiplier - fees;

                    return (
                      <tr key={trade.id}>
                        <td style={styles.tableCell}><strong>{trade.ticker}</strong></td>
                        <td style={styles.tableCell}><span style={trade.direction === 'buy' ? styles.buyText : styles.sellText}>{trade.direction.toUpperCase()}</span></td>
                        <td style={styles.tableCell}>{trade.quantity}</td>
                        <td style={styles.tableCell}>{formatPrice(trade.entry_price)}</td>
                        <td style={styles.tableCell}>{quote?.price != null ? formatPrice(quote.price) : '—'}</td>
                        <td style={styles.tableCell}><strong style={{ color: unrealized >= 0 ? '#16a34a' : '#dc2626' }}>{formatPnl(unrealized)}</strong></td>
                        <td style={styles.tableCell}>{formatDuration(trade.opened_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div style={styles.sectionHeader}>
            <div>
              <h3 style={styles.sectionTitle}>Period goals</h3>
              <p style={styles.sectionDescription}>Active goals compared against closed-trade P/L.</p>
            </div>
          </div>

          {dashboard.goals.length === 0 ? (
            <EmptyState message="No active goals for this period." />
          ) : (
            <div style={styles.stack}>
              {dashboard.goals.map((goal) => (
                <article key={goal.goal_id} style={styles.goalCard}>
                  <div style={styles.tradeTopline}>
                    <div>
                      <h3 style={styles.tradeTicker}>{goal.period_type[0].toUpperCase() + goal.period_type.slice(1)} goal</h3>
                      <p style={styles.muted}>Target {formatCurrency(goal.target_pnl)}</p>
                    </div>
                    <span style={getStatusBadgeStyle(goal.status, styles)}>
                      {goal.signal}
                    </span>
                  </div>

                  <div style={styles.goalSummary}>
                    <Metric label="Actual" value={formatCurrency(goal.actual_pnl)} />
                    <Metric label="Expected" value={formatCurrency(goal.expected_progress)} />
                    <Metric label="Progress" value={`${Math.round(goal.progress_percentage)}%`} />
                  </div>

                  <div style={styles.progressBar}>
                    <div style={{ ...styles.progressFill, width: `${Math.min(goal.progress_percentage, 100)}%`, background: getProgressColor(goal.status, goal.achieved) }} />
                  </div>

                  <p style={styles.paceText}>
                    Pace: {formatCurrency(goal.pace_pnl)} {goal.pace_pnl >= 0 ? 'above' : 'below'} expected pace
                  </p>
                </article>
              ))}
            </div>
          )}

          <div style={{ ...styles.sectionHeader, marginTop: 28 }}>
            <div>
              <h3 style={styles.sectionTitle}>Closed trade summary</h3>
              <p style={styles.sectionDescription}>{closedTrades.length} closed trade{closedTrades.length === 1 ? '' : 's'} in this period.</p>
            </div>
          </div>

          {closedTrades.length === 0 ? (
            <EmptyState message="No closed trades in this period." />
          ) : (
            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.tableHead}>Ticker</th>
                    <th style={styles.tableHead}>Direction</th>
                    <th style={styles.tableHead}>Entry</th>
                    <th style={styles.tableHead}>Exit</th>
                    <th style={styles.tableHead}>P/L</th>
                    <th style={styles.tableHead}>Closed</th>
                  </tr>
                </thead>
                <tbody>
                  {closedTrades.map((trade) => (
                    <tr key={trade.id}>
                      <td style={styles.tableCell}><strong>{trade.ticker}</strong></td>
                      <td style={styles.tableCell}>{trade.direction.toUpperCase()}</td>
                      <td style={styles.tableCell}>{formatPrice(trade.entry_price)}</td>
                      <td style={styles.tableCell}>{formatPrice(trade.exit_price)}</td>
                      <td style={styles.tableCell}><strong style={{ color: Number(trade.pnl || 0) >= 0 ? '#16a34a' : '#dc2626' }}>{formatPnl(trade.pnl)}</strong></td>
                      <td style={styles.tableCell}>{formatDateTime(trade.closed_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ ...styles.sectionHeader, marginTop: 28 }}>
            <div>
              <h3 style={styles.sectionTitle}>Daily P/L</h3>
              <p style={styles.sectionDescription}>Profit and loss by day for the selected period.</p>
            </div>
          </div>

          <DashboardInsights
            insights={insights}
            realtimeQuoteMap={realtimeQuoteMap}
            quotesLive={quotesLive}
          />

          <CalendarGrid daily={daily} />
        </>
      )}
    </section>
  );
}

function DashboardInsights({
  insights,
  realtimeQuoteMap,
  quotesLive,
}: {
  insights: ReturnType<typeof useDashboardInsights>;
  realtimeQuoteMap: Map<string, number | null>;
  quotesLive: boolean;
}) {
  const { equityCurve, bySymbol, closeAll, loading, error } = insights;

  if (loading) return <EmptyState message="Loading insights..." />;
  if (error) return <ErrorState message={error} />;

  return (
    <>
      {equityCurve?.equity_curve?.length > 0 && (
        <>
          <div style={{ ...styles.sectionHeader, marginTop: 28 }}>
            <div>
              <h3 style={styles.sectionTitle}>Equity curve</h3>
              <p style={styles.sectionDescription}>Cumulative P/L over the selected period.</p>
            </div>
          </div>
          <EquityCurveChart data={equityCurve.equity_curve} />
          <InsightList insights={equityCurve.insights} />
        </>
      )}

      {bySymbol?.by_symbol?.length > 0 && (
        <>
          <div style={{ ...styles.sectionHeader, marginTop: 28 }}>
            <div>
              <h3 style={styles.sectionTitle}>By symbol</h3>
              <p style={styles.sectionDescription}>Closed trades grouped by ticker.</p>
            </div>
          </div>
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.tableHead}>Ticker</th>
                  <th style={styles.tableHead}>Trades</th>
                  <th style={styles.tableHead}>Win rate</th>
                  <th style={styles.tableHead}>Total P/L</th>
                </tr>
              </thead>
              <tbody>
                {bySymbol.by_symbol.map((row: any) => (
                  <tr key={row.ticker}>
                    <td style={styles.tableCell}><strong>{row.ticker}</strong></td>
                    <td style={styles.tableCell}>{row.trade_count}</td>
                    <td style={styles.tableCell}>{row.win_rate}%</td>
                    <td style={styles.tableCell}><strong style={{ color: row.total_pnl >= 0 ? '#16a34a' : '#dc2626' }}>{formatPnl(row.total_pnl)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <InsightList insights={bySymbol.insights} />
        </>
      )}

      {closeAll && (
        <>
          <div style={{ ...styles.sectionHeader, marginTop: 28 }}>
            <div>
              <h3 style={styles.sectionTitle}>Total P/L if close all now</h3>
              <p style={styles.sectionDescription}>
                {quotesLive ? 'Live prices' : 'Polling prices'} · open positions in this period.
              </p>
            </div>
            <span style={{ ...styles.badge, ...(quotesLive ? styles.badgePositive : styles.badgeNeutral) }}>
              {quotesLive ? 'Live' : 'Polling'}
            </span>
          </div>
          <CloseAllCard data={closeAll} realtimeQuoteMap={realtimeQuoteMap} />
        </>
      )}
    </>
  );
}

function EquityCurveChart({ data }: { data: { date: string; cumulative_pnl: number }[] }) {
  const width = 600;
  const height = 180;
  const pad = 24;
  const values = data.map((d) => d.cumulative_pnl);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 0);
  const range = max - min || 1;
  const stepX = data.length > 1 ? (width - pad * 2) / (data.length - 1) : 0;
  const points = data.map((d, i) => {
    const x = pad + stepX * i;
    const y = pad + (1 - (d.cumulative_pnl - min) / range) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const lastX = pad + stepX * (data.length - 1);
  const areaPoints = `M ${pad},${height - pad} L ${points.join(' L ')} L ${lastX.toFixed(1)},${height - pad} Z`;
  const last = data[data.length - 1];
  const positive = last.cumulative_pnl >= 0;
  const stroke = positive ? '#16a34a' : '#dc2626';
  return (
    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 12, marginBottom: 12 }}>
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label="Equity curve">
        <path d={areaPoints} fill={positive ? 'rgba(22,163,74,0.08)' : 'rgba(220,38,38,0.08)'} />
        <polyline points={points.join(' ')} fill="none" stroke={stroke} strokeWidth={2} />
      </svg>
    </div>
  );
}

function InsightList({ insights }: { insights: string[] }) {
  if (!insights?.length) return null;
  return (
    <div style={styles.stack}>
      {insights.map((text, i) => (
        <div key={i} style={{ ...styles.goalCard, padding: 12 }}>
          <p style={{ ...styles.muted, margin: 0 }}>{text}</p>
        </div>
      ))}
    </div>
  );
}

function CloseAllCard({ data, realtimeQuoteMap }: { data: any; realtimeQuoteMap: Map<string, number | null> }) {
  const positions = (data.positions || []) as any[];
  const closedPnl = Number(data.closed_pnl || 0);
  const rows = positions.map((p) => {
    const price = realtimeQuoteMap.get(p.ticker) ?? p.current_price;
    const entry = Number(p.entry_price);
    const qty = Number(p.quantity);
    const fees = Number(p.fees || 0);
    const multiplier = p.direction === 'sell' ? -1 : 1;
    const unrealized = (Number(price) - entry) * qty * multiplier - fees;
    return { ...p, livePrice: price, unrealized };
  });
  const liveUnrealized = rows.reduce((sum, r) => sum + (r.unrealized || 0), 0);
  const total = closedPnl + liveUnrealized;
  return (
    <div style={styles.stack}>
      <article style={styles.goalCard}>
        <div style={styles.tradeTopline}>
          <div>
            <h3 style={styles.tradeTicker}>Projected P/L</h3>
            <p style={styles.muted}>Closed P/L this period + unrealized if closed now.</p>
          </div>
          <strong style={{ color: total >= 0 ? '#16a34a' : '#dc2626', fontSize: 22 }}>{formatPnl(total)}</strong>
        </div>
        <div style={styles.goalSummary}>
          <Metric label="Closed P/L" value={formatPnl(closedPnl)} />
          <Metric label="If closed now" value={formatPnl(liveUnrealized)} />
        </div>
        {rows.length === 0 ? (
          <p style={styles.muted}>No open positions in this period.</p>
        ) : (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.tableHead}>Ticker</th>
                  <th style={styles.tableHead}>Qty</th>
                  <th style={styles.tableHead}>Entry</th>
                  <th style={styles.tableHead}>Current</th>
                  <th style={styles.tableHead}>Unrealized P/L</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td style={styles.tableCell}><strong>{r.ticker}</strong></td>
                    <td style={styles.tableCell}>{r.quantity}</td>
                    <td style={styles.tableCell}>{formatPrice(r.entry_price)}</td>
                    <td style={styles.tableCell}>{formatPrice(r.livePrice)}</td>
                    <td style={styles.tableCell}><strong style={{ color: r.unrealized >= 0 ? '#16a34a' : '#dc2626' }}>{formatPnl(r.unrealized)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </div>
  );
}

function OpenPositionsPage({ positions, onReload }: { positions: ReturnType<typeof useOpenPositions>; onReload: () => void }) {
  return (
    <section style={styles.card}>
      <div style={styles.sectionHeader}>
        <div>
          <h2 style={styles.sectionTitle}>Open Positions</h2>
          <p style={styles.sectionDescription}>
            {positions.loading ? 'Loading...' : `${positions.positions.length} open position${positions.positions.length === 1 ? '' : 's'}`}
          </p>
        </div>
        <button style={styles.secondaryButton} type="button" onClick={onReload} disabled={positions.loading}>
          {positions.loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {positions.error && <ErrorState message={positions.error} />}

      {positions.positions.length === 0 && !positions.loading && !positions.error ? (
        <EmptyState message="No open positions. Create a trade without closing it to see it here." />
      ) : (
        <div style={{ ...styles.tableWrapper, marginBottom: 24 }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.tableHead}>Ticker</th>
                <th style={styles.tableHead}>Direction</th>
                <th style={styles.tableHead}>Qty</th>
                <th style={styles.tableHead}>Time Open</th>
                <th style={styles.tableHead}>Entry</th>
                <th style={styles.tableHead}>Current</th>
                <th style={styles.tableHead}>Change %</th>
                <th style={styles.tableHead}>Unrealized P/L</th>
                <th style={styles.tableHead}>% P/L</th>
                <th style={styles.tableHead}>Recommendation</th>
              </tr>
            </thead>
            <tbody>
              {positions.positions.map((pos) => {
                const trade = pos.trade;
                const quantity = Number(trade.quantity);
                const entry = Number(trade.entry_price);
                const fees = Number(trade.fees || 0);
                const multiplier = trade.direction === 'buy' ? 1 : -1;
                const unrealized = pos.unrealized_pnl ?? ((pos.current_price ?? entry) - entry) * quantity * multiplier - fees;
                const pnlPercent = pos.unrealized_pnl_percent != null ? Number(pos.unrealized_pnl_percent) : ((pos.current_price ?? entry) - entry) / entry * 100;
                const changePercent = pos.quote?.change_percent != null ? Number(pos.quote.change_percent) : null;

                return (
                  <tr key={trade.id}>
                    <td style={styles.tableCell}><strong>{trade.ticker}</strong></td>
                    <td style={styles.tableCell}><span style={trade.direction === 'buy' ? styles.buyText : styles.sellText}>{trade.direction.toUpperCase()}</span></td>
                    <td style={styles.tableCell}>{trade.quantity}</td>
                    <td style={styles.tableCell}>{formatDuration(trade.opened_at)}</td>
                    <td style={styles.tableCell}>{formatPrice(trade.entry_price)}</td>
                    <td style={styles.tableCell}>{pos.current_price != null ? formatPrice(pos.current_price) : '—'}</td>
                    <td style={styles.tableCell}>
                      {changePercent != null ? (
                        <strong style={{ color: changePercent >= 0 ? '#16a34a' : '#dc2626' }}>
                          {changePercent >= 0 ? '+' : ''}{formatPercent(changePercent)}
                        </strong>
                      ) : '—'}
                    </td>
                    <td style={styles.tableCell}><strong style={{ color: unrealized >= 0 ? '#16a34a' : '#dc2626' }}>{formatPnl(unrealized)}</strong></td>
                    <td style={styles.tableCell}>
                      {pnlPercent != null ? (
                        <strong style={{ color: pnlPercent >= 0 ? '#16a34a' : '#dc2626' }}>
                          {pnlPercent >= 0 ? '+' : ''}{formatPercent(pnlPercent)}
                        </strong>
                      ) : '--'}
                    </td>
                    <td style={styles.tableCell}>{getRecommendationBadge(pos.recommendation)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {positions.totalUnrealizedPnl != null && positions.positions.length > 0 && (
        <div style={{ ...styles.metricsGrid, marginTop: 8 }}>
          <MetricCard label="Total Unrealized P/L" value={formatCurrency(positions.totalUnrealizedPnl)} tone={positions.totalUnrealizedPnl >= 0 ? 'positive' : 'negative'} />
        </div>
      )}
    </section>
  );
}

function getRecommendationBadge(recommendation: string | null): React.ReactNode {
  if (!recommendation) return <span style={{ color: '#64748b' }}>—</span>;

  let label = '';
  let style: CSSProperties = {};

  switch (recommendation) {
    case 'take_profit':
      label = 'Take Profit';
      style = { ...styles.achievedBadge };
      break;
    case 'stop_loss':
      label = 'Stop Loss';
      style = { ...styles.sellBadge };
      break;
    case 'review':
      label = 'Review';
      style = { background: '#fef9c3', color: '#854d0e', borderRadius: 999, padding: '6px 10px', fontWeight: 900, fontSize: 12 };
      break;
    default:
      label = 'Hold';
      style = { ...styles.pendingBadge };
  }

  return <span style={style}>{label}</span>;
}

function MetricCard({ label, value, tone }: { label: string; value: string; tone?: 'positive' | 'negative' }) {
  return (
    <div style={styles.metricCard}>
      <span style={styles.metricLabel}>{label}</span>
      <strong style={{ ...styles.metricValue, color: tone === 'positive' ? '#16a34a' : tone === 'negative' ? '#dc2626' : undefined }}>{value}</strong>
    </div>
  );
}

function Metric({ label, value, compact }: { label: string; value: string; compact?: boolean }) {
  return (
    <div style={compact ? styles.metricCompact : styles.metric}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return <p style={styles.emptyState}>{message}</p>;
}

function ErrorState({ message }: { message: string }) {
  return <p style={styles.errorState}>{message}</p>;
}

function getStatusBadgeStyle(status: string, styleOverrides: Record<string, CSSProperties>) {
  switch (status) {
    case 'ahead':
    case 'completed':
      return { ...styleOverrides.achievedBadge, background: '#dcfce7', color: '#166534' };
    case 'on_track':
      return { ...styleOverrides.pendingBadge, background: '#dbeafe', color: '#1d4ed8' };
    case 'behind':
      return { background: '#fee2e2', color: '#991b1b', borderRadius: 999, padding: '6px 10px', fontWeight: 900, fontSize: 12 };
    default:
      return styleOverrides.pendingBadge;
  }
}

function getProgressColor(status: string, achieved: boolean) {
  if (achieved) return '#16a34a';
  switch (status) {
    case 'ahead':
      return '#16a34a';
    case 'on_track':
      return '#2563eb';
    case 'behind':
      return '#dc2626';
    default:
      return '#2563eb';
  }
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value));
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function toDateInputValue(date: Date): string {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function toDateTimeLocalValue(value: string): string {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

function CalendarGrid({ daily }: { daily: { date: string; pnl: number; trade_count: number; win_count: number }[] }) {
  if (!daily || daily.length === 0) {
    return <EmptyState message="No daily data available for the selected period." />;
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const cells = daily.map((day) => {
    const date = new Date(day.date + 'T00:00:00');
    const dayName = dayNames[date.getDay()];
    const pnlColor = day.pnl > 0 ? '#16a34a' : day.pnl < 0 ? '#dc2626' : '#64748b';
    const bgColor = day.pnl > 0 ? '#dcfce7' : day.pnl < 0 ? '#fee2e2' : '#f8fafc';

    return (
      <div
        key={day.date}
        style={{
          border: '1px solid #e2e8f0',
          borderRadius: 10,
          padding: 10,
          backgroundColor: bgColor,
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          minHeight: 70,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 900, fontSize: 12, color: '#334155' }}>{dayName}</span>
          <span style={{ fontWeight: 800, fontSize: 12, color: '#475569' }}>{date.getDate()}</span>
        </div>
        <strong style={{ color: pnlColor, fontSize: 13 }}>
          {day.pnl !== 0 ? (day.pnl > 0 ? '+' : '') + formatPnl(day.pnl) : '—'}
        </strong>
        <span style={{ fontSize: 11, color: '#64748b' }}>
          {day.trade_count > 0 ? `${day.trade_count} trade${day.trade_count === 1 ? '' : 's'} (${day.win_count}W)` : 'No trades'}
        </span>
      </div>
    );
  });

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        gap: 8,
      }}
    >
      {cells}
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    padding: 32,
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
    marginBottom: 24,
  },
  eyebrow: {
    margin: '0 0 8px',
    color: '#2563eb',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    fontSize: 12,
  },
  title: {
    margin: 0,
    fontSize: 36,
    lineHeight: 1.1,
    letterSpacing: '-0.04em',
  },
  tabs: {
    display: 'flex',
    gap: 8,
    padding: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 999,
    width: 'fit-content',
    marginBottom: 24,
  },
  tab: {
    border: 0,
    borderRadius: 999,
    padding: '10px 18px',
    background: 'transparent',
    cursor: 'pointer',
    fontWeight: 700,
    color: '#475569',
  },
  activeTab: {
    backgroundColor: '#ffffff',
    color: '#0f172a',
    boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
  },
  gridTwo: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 0.9fr) minmax(0, 1.1fr)',
    gap: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 24,
    padding: 24,
    boxShadow: '0 20px 50px rgba(15, 23, 42, 0.06)',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 20,
  },
  sectionTitle: {
    margin: 0,
    fontSize: 22,
    letterSpacing: '-0.02em',
  },
  sectionDescription: {
    margin: '6px 0 0',
    color: '#64748b',
  },
  periodButtons: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'flex-end',
  },
  periodButton: {
    border: '1px solid #cbd5e1',
    borderRadius: 999,
    padding: '8px 12px',
    background: '#ffffff',
    cursor: 'pointer',
    fontWeight: 700,
    color: '#475569',
  },
  activePeriodButton: {
    borderColor: '#2563eb',
    backgroundColor: '#2563eb',
    color: '#ffffff',
  },
  primaryButton: {
    border: 0,
    borderRadius: 12,
    padding: '12px 16px',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontWeight: 800,
    cursor: 'pointer',
  },
  secondaryButton: {
    border: '1px solid #cbd5e1',
    borderRadius: 12,
    padding: '10px 14px',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontWeight: 800,
    cursor: 'pointer',
  },
  ghostButton: {
    border: '1px solid #cbd5e1',
    borderRadius: 12,
    padding: '10px 14px',
    backgroundColor: '#ffffff',
    color: '#475569',
    fontWeight: 800,
    cursor: 'pointer',
  },
  dateInput: {
    border: '1px solid #cbd5e1',
    borderRadius: 12,
    padding: '10px 14px',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontWeight: 800,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  form: {
    display: 'grid',
    gap: 14,
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 14,
  },
  field: {
    display: 'grid',
    gap: 6,
    color: '#334155',
    fontWeight: 700,
    fontSize: 13,
  },
  inlineField: {
    display: 'grid',
    gap: 6,
    color: '#334155',
    fontWeight: 700,
    fontSize: 13,
  },
  stack: {
    display: 'grid',
    gap: 14,
  },
  tradeCard: {
    border: '1px solid #e2e8f0',
    borderRadius: 18,
    padding: 16,
    display: 'grid',
    gap: 14,
  },
  tradeTopline: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 16,
    alignItems: 'flex-start',
  },
  tradeTicker: {
    margin: 0,
    fontSize: 18,
  },
  muted: {
    margin: '4px 0 0',
    color: '#64748b',
  },
  metricRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 10,
  },
  metric: {
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#f8fafc',
  },
  metricCompact: {
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: 10,
    backgroundColor: '#f8fafc',
  },
  metricLabel: {
    display: 'block',
    color: '#64748b',
    fontSize: 12,
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    marginBottom: 6,
  },
  metricValue: {
    display: 'block',
    fontSize: 24,
    letterSpacing: '-0.03em',
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
    gap: 12,
    marginBottom: 24,
  },
  metricCard: {
    border: '1px solid #e2e8f0',
    borderRadius: 18,
    padding: 18,
    backgroundColor: '#f8fafc',
  },
  buyBadge: {
    borderRadius: 999,
    padding: '6px 10px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    fontWeight: 900,
    fontSize: 12,
  },
  sellBadge: {
    borderRadius: 999,
    padding: '6px 10px',
    backgroundColor: '#fee2e2',
    color: '#991b1b',
    fontWeight: 900,
    fontSize: 12,
  },
  buyText: {
    color: '#166534',
    fontWeight: 800,
  },
  sellText: {
    color: '#991b1b',
    fontWeight: 800,
  },
  closeForm: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr auto auto',
    gap: 10,
    alignItems: 'end',
  },
  tableWrapper: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 14,
  },
  tableHead: {
    textAlign: 'left',
    padding: 12,
    borderBottom: '1px solid #e2e8f0',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
    fontSize: 12,
  },
  tableCell: {
    padding: 12,
    borderBottom: '1px solid #f1f5f9',
  },
  goalCard: {
    border: '1px solid #e2e8f0',
    borderRadius: 18,
    padding: 16,
    display: 'grid',
    gap: 14,
  },
  goalSummary: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 10,
  },
  progressBar: {
    height: 10,
    borderRadius: 999,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    transition: 'width 180ms ease',
  },
  achievedBadge: {
    borderRadius: 999,
    padding: '6px 10px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    fontWeight: 900,
    fontSize: 12,
  },
  pendingBadge: {
    borderRadius: 999,
    padding: '6px 10px',
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
    fontWeight: 900,
    fontSize: 12,
  },
  paceText: {
    margin: 0,
    fontSize: 13,
    color: '#64748b',
    fontWeight: 700,
  },
  emptyState: {
    border: '1px dashed #cbd5e1',
    borderRadius: 16,
    padding: 24,
    textAlign: 'center',
    color: '#64748b',
    backgroundColor: '#f8fafc',
  },
  errorState: {
    border: '1px solid #fecaca',
    borderRadius: 16,
    padding: 14,
    color: '#991b1b',
    backgroundColor: '#fee2e2',
    fontWeight: 700,
  },
  badge: {
    borderRadius: 999,
    padding: '6px 10px',
    fontWeight: 800,
    fontSize: 12,
  },
  badgePositive: {
    backgroundColor: '#dcfce7',
    color: '#166534',
  },
  badgeNeutral: {
    backgroundColor: '#e2e8f0',
    color: '#475569',
  },
};
