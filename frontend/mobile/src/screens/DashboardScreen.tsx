import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../../../src/api/client';
import { formatPercent, formatPnl, formatPrice } from '../../../src/utils/formatters';

type Period = 'today' | 'week' | 'month' | '30d';

interface DashboardData {
  period: Period;
  start_date: string;
  end_date: string;
  total_pnl: number;
  trade_count: number;
  win_rate: number;
  open_positions: number;
  closed_trades: any[];
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 16,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0f172a',
  },
  eyebrow: {
    fontSize: 12,
    color: '#2563eb',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  periodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  periodButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  activePeriodButton: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  dateInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    color: '#0f172a',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  button: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    fontWeight: '800',
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    color: '#ffffff',
  },
  ghostButton: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    color: '#475569',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    flex: '1 1 45%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
  },
  metricLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '700',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 18,
    color: '#0f172a',
    fontWeight: '900',
  },
  sectionHeader: {
    marginTop: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
  },
  sectionDescription: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  tableWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  tableHead: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tableCell: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  calendarCell: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 10,
    minWidth: '42%',
    flexGrow: 1,
  },
  calendarDayName: {
    fontWeight: '900',
    fontSize: 12,
    color: '#334155',
  },
  calendarDayNumber: {
    fontWeight: '800',
    fontSize: 12,
    color: '#475569',
  },
  calendarPnl: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  calendarMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  emptyState: {
    padding: 24,
    textAlign: 'center',
    color: '#64748b',
  },
  errorText: {
    color: '#991b1b',
    marginBottom: 8,
  },
});

export default function DashboardScreen() {
  const [period, setPeriod] = useState<Period>('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [closedTrades, setClosedTrades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/dashboard/pnls', {
        params: {
          period,
          ...(startDate ? { start_date: startDate } : {}),
          ...(endDate ? { end_date: endDate } : {}),
        },
      }).then(r => r.data);
      setDashboard(data);
      setClosedTrades(data.closed_trades || []);
    } catch (err: any) {
      const msg = err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to load dashboard';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [period, startDate, endDate]);

  useEffect(() => {
    load();
  }, [load]);

  const daily = useMemo(() => {
    if (!dashboard?.start_date || !dashboard?.end_date || !closedTrades.length) return [];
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
        ...(tradeMap.get(key) || { pnl: 0, trade_count: 0, win_count: 0 }),
      });
      current.setDate(current.getDate() + 1);
    }
    return result;
  }, [closedTrades, dashboard?.start_date, dashboard?.end_date]);

  if (loading && !dashboard) {
    return (
      <View style={styles.page}>
        <Text style={styles.emptyState}>Loading dashboard...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.page}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={load}>
          <Text style={{ color: '#ffffff', fontWeight: '800' }}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Trading Tracker</Text>
        <Text style={styles.title}>Dashboard</Text>
      </View>

      <View style={styles.periodRow}>
        {(['today', 'week', 'month', '30d'] as Period[]).map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.periodButton,
              period === item ? styles.activePeriodButton : {},
            ]}
            onPress={() => setPeriod(item)}
          >
            <Text
              style={{
                color: period === item ? '#ffffff' : '#0f172a',
                fontWeight: '800',
                fontSize: 12,
              }}
            >
              {item === '30d' ? '30 days' : item[0].toUpperCase() + item.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.dateRow}>
        <TextInput
          style={styles.dateInput}
          placeholder="Start date"
          value={startDate}
          onChangeText={setStartDate}
        />
        <TextInput
          style={styles.dateInput}
          placeholder="End date"
          value={endDate}
          onChangeText={setEndDate}
        />
      </View>

      <View style={styles.buttonRow}>
        {(startDate || endDate) && (
          <TouchableOpacity
            style={[styles.button, styles.ghostButton]}
            onPress={() => {
              setStartDate('');
              setEndDate('');
              setPeriod('today');
            }}
          >
            <Text style={{ color: '#475569', fontWeight: '800' }}>Clear</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={load}>
          <Text style={{ color: '#ffffff', fontWeight: '800' }}>Apply</Text>
        </TouchableOpacity>
      </View>

      {dashboard && (
        <>
          <View style={styles.metricsGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Total P/L</Text>
              <Text style={{ ...styles.metricValue, color: dashboard.total_pnl >= 0 ? '#16a34a' : '#dc2626' }}>
                {formatPnl(dashboard.total_pnl)}
              </Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Trades</Text>
              <Text style={styles.metricValue}>{String(dashboard.trade_count)}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Win rate</Text>
              <Text style={styles.metricValue}>{formatPercent(dashboard.win_rate)}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Open positions</Text>
              <Text style={styles.metricValue}>{String(dashboard.open_positions)}</Text>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Closed trades</Text>
            <Text style={styles.sectionDescription}>{closedTrades.length} closed trades in this period.</Text>
          </View>

          {closedTrades.length === 0 ? (
            <Text style={styles.emptyState}>No closed trades in this period.</Text>
          ) : (
            <View style={styles.tableWrapper}>
              {closedTrades.map((trade) => (
                <View key={trade.id} style={styles.tableCell}>
                  <Text style={{ fontWeight: '900' }}>{trade.ticker}</Text>
                  <Text style={styles.tableCell}>{trade.direction.toUpperCase()}</Text>
                  <Text style={styles.tableCell}>{trade.pnl != null ? formatPnl(trade.pnl) : '—'}</Text>
                  <Text style={styles.tableCell}>
                    {trade.closed_at ? new Date(trade.closed_at).toLocaleDateString() : '—'}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Daily P/L</Text>
            <Text style={styles.sectionDescription}>Profit and loss by day.</Text>
          </View>

          <View style={styles.calendarGrid}>
            {daily.map((day) => {
              const pnlColor = day.pnl > 0 ? '#16a34a' : day.pnl < 0 ? '#dc2626' : '#64748b';
              const bgColor = day.pnl > 0 ? '#dcfce7' : day.pnl < 0 ? '#fee2e2' : '#f8fafc';
              const date = new Date(day.date + 'T00:00:00');
              const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
              return (
                <View key={day.date} style={[styles.calendarCell, { backgroundColor: bgColor }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.calendarDayName}>{dayName}</Text>
                    <Text style={styles.calendarDayNumber}>{date.getDate()}</Text>
                  </View>
                  <Text style={[styles.calendarPnl, { color: pnlColor }]}>
                    {day.pnl !== 0 ? `${day.pnl > 0 ? '+' : ''}${formatPnl(day.pnl)}` : '—'}
                  </Text>
                  <Text style={styles.calendarMeta}>
                    {day.trade_count > 0 ? `${day.trade_count} trade${day.trade_count === 1 ? '' : 's'} (${day.win_count}W)` : 'No trades'}
                  </Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}
