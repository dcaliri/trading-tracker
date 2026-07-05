import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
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

interface OpenPosition {
  trade: any;
  current_price: number | null;
  unrealized_pnl: number | null;
  unrealized_pnl_percent: number | null;
  recommendation: string | null;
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
  dateButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: 14,
  },
  dateButtonText: {
    color: '#0f172a',
    fontSize: 14,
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
  tableRow: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    flexDirection: 'row',
    gap: 12,
  },
  tableCell: {
    fontSize: 13,
    color: '#0f172a',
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
  closedTradeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  closedTradeRow: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  closedTradeRowCollapsed: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 12,
    alignItems: 'center',
  },
  closedTradeRowExpanded: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  positivePnl: {
    color: '#16a34a',
    fontWeight: '800',
  },
  negativePnl: {
    color: '#dc2626',
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
  },
  datePickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
  },
  datePickerButtonText: {
    color: '#0f172a',
    fontSize: 14,
  },
  datePickerButtonPlaceholder: {
    color: '#64748b',
    fontSize: 14,
  },
});

function DatePickerModal({ visible, value, onClose, onChange }: { visible: boolean; value: string; onClose: () => void; onChange: (value: string) => void }) {
  const today = new Date();
  const initial = value ? new Date(value + 'T00:00:00') : today;
  const year = initial.getFullYear();
  const month = initial.getMonth();
  const day = initial.getDate();

  const [selectedYear, setSelectedYear] = useState(year);
  const [selectedMonth, setSelectedMonth] = useState(month);
  const [selectedDay, setSelectedDay] = useState(day);

  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

  const handleConfirm = () => {
    const monthStr = String(selectedMonth + 1).padStart(2, '0');
    const dayStr = String(selectedDay).padStart(2, '0');
    onChange(`${selectedYear}-${monthStr}-${dayStr}`);
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Select date</Text>

          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontWeight: '800', marginBottom: 4 }}>Year</Text>
              <ScrollView style={{ maxHeight: 120 }} nestedScrollEnabled>
                {Array.from({ length: 10 }, (_, i) => today.getFullYear() - 5 + i).map((y) => (
                  <TouchableOpacity
                    key={y}
                    style={{
                      paddingVertical: 8,
                      backgroundColor: y === selectedYear ? '#2563eb' : 'transparent',
                      borderRadius: 8,
                    }}
                    onPress={() => {
                      setSelectedYear(y);
                      const maxDay = new Date(y, selectedMonth + 1, 0).getDate();
                      if (selectedDay > maxDay) setSelectedDay(maxDay);
                    }}
                  >
                    <Text style={{ color: y === selectedYear ? '#ffffff' : '#0f172a', fontWeight: '700', textAlign: 'center' }}>{y}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontWeight: '800', marginBottom: 4 }}>Month</Text>
              <ScrollView style={{ maxHeight: 120 }} nestedScrollEnabled>
                {Array.from({ length: 12 }, (_, i) => i).map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={{
                      paddingVertical: 8,
                      backgroundColor: m === selectedMonth ? '#2563eb' : 'transparent',
                      borderRadius: 8,
                    }}
                    onPress={() => {
                      setSelectedMonth(m);
                      const maxDay = new Date(selectedYear, m + 1, 0).getDate();
                      if (selectedDay > maxDay) setSelectedDay(maxDay);
                    }}
                  >
                    <Text style={{ color: m === selectedMonth ? '#ffffff' : '#0f172a', fontWeight: '700', textAlign: 'center' }}>
                      {new Date(0, m).toLocaleString('default', { month: 'short' })}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontWeight: '800', marginBottom: 4 }}>Day</Text>
              <ScrollView style={{ maxHeight: 120 }} nestedScrollEnabled>
                {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                  <TouchableOpacity
                    key={d}
                    style={{
                      paddingVertical: 8,
                      backgroundColor: d === selectedDay ? '#2563eb' : 'transparent',
                      borderRadius: 8,
                    }}
                    onPress={() => setSelectedDay(d)}
                  >
                    <Text style={{ color: d === selectedDay ? '#ffffff' : '#0f172a', fontWeight: '700', textAlign: 'center' }}>{d}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <TouchableOpacity style={[styles.button, styles.ghostButton]} onPress={handleCancel}>
              <Text style={{ color: '#475569', fontWeight: '800' }}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={handleConfirm}>
              <Text style={{ color: '#ffffff', fontWeight: '800' }}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function DashboardScreen() {
  const [period, setPeriod] = useState<Period>('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [closedTrades, setClosedTrades] = useState<any[]>([]);
  const [openPositions, setOpenPositions] = useState<OpenPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [closedExpanded, setClosedExpanded] = useState(false);
  const [startDatePickerVisible, setStartDatePickerVisible] = useState(false);
  const [endDatePickerVisible, setEndDatePickerVisible] = useState(false);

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

  const loadOpenPositions = useCallback(async () => {
    try {
      const data = await api.get('/open_positions').then(r => r.data);
      setOpenPositions(data.positions || []);
    } catch {
      // ignore open positions error
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadOpenPositions();
    const interval = setInterval(loadOpenPositions, 15000);
    return () => clearInterval(interval);
  }, [loadOpenPositions]);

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

  const unrealizedPnl = useMemo(() => {
    return openPositions.reduce((sum, pos) => {
      const trade = pos.trade;
      const price = Number(pos.current_price ?? trade.entry_price);
      const quantity = Number(trade.quantity);
      const entry = Number(trade.entry_price);
      const fees = Number(trade.fees || 0);
      const multiplier = trade.direction === 'sell' ? -1 : 1;
      return sum + (price - entry) * quantity * multiplier - fees;
    }, 0);
  }, [openPositions]);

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
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setStartDatePickerVisible(true)}
        >
          <Text style={startDate ? styles.datePickerButtonText : styles.datePickerButtonPlaceholder}>
            {startDate || 'Start date'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setEndDatePickerVisible(true)}
        >
          <Text style={endDate ? styles.datePickerButtonText : styles.datePickerButtonPlaceholder}>
            {endDate || 'End date'}
          </Text>
        </TouchableOpacity>
      </View>

      <DatePickerModal
        visible={startDatePickerVisible}
        value={startDate}
        onClose={() => setStartDatePickerVisible(false)}
        onChange={setStartDate}
      />
      <DatePickerModal
        visible={endDatePickerVisible}
        value={endDate}
        onClose={() => setEndDatePickerVisible(false)}
        onChange={setEndDate}
      />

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
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Unrealized P/L</Text>
              <Text style={{ ...styles.metricValue, color: unrealizedPnl >= 0 ? '#16a34a' : '#dc2626' }}>
                {formatPnl(unrealizedPnl)}
              </Text>
            </View>
          </View>

          {openPositions.length > 0 && (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Open positions</Text>
              <Text style={styles.sectionDescription}>Live prices update every 15 seconds.</Text>
            </View>
          )}

          {openPositions.length > 0 && (
            <View style={styles.tableWrapper}>
              <View style={{ flexDirection: 'row', backgroundColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 10, gap: 8 }}>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 12, color: '#334155' }}>Ticker</Text>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 12, color: '#334155' }}>Direction</Text>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 12, color: '#334155' }}>Qty</Text>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 12, color: '#334155' }}>Entry</Text>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 12, color: '#334155' }}>Current</Text>
                <Text style={{ flex: 1, fontWeight: '800', fontSize: 12, color: '#334155' }}>Unrealized P/L</Text>
              </View>
              {openPositions.map((pos) => {
                const trade = pos.trade;
                const currentPrice = Number(pos.current_price ?? trade.entry_price);
                const quantity = Number(trade.quantity);
                const entry = Number(trade.entry_price);
                const fees = Number(trade.fees || 0);
                const multiplier = trade.direction === 'sell' ? -1 : 1;
                const unrealized = (currentPrice - entry) * quantity * multiplier - fees;
                const unrealizedColor = unrealized >= 0 ? '#16a34a' : '#dc2626';
                return (
                  <View key={trade.id} style={styles.tableRow}>
                    <Text style={{ flex: 1, fontWeight: '900' }}>{trade.ticker}</Text>
                    <Text style={{ flex: 1, color: trade.direction === 'buy' ? '#166534' : '#991b1b', fontWeight: '800' }}>
                      {trade.direction.toUpperCase()}
                    </Text>
                    <Text style={{ flex: 1 }}>{trade.quantity}</Text>
                    <Text style={{ flex: 1 }}>{formatPrice(entry)}</Text>
                    <Text style={{ flex: 1 }}>{pos.current_price != null ? formatPrice(pos.current_price) : '—'}</Text>
                    <Text style={{ flex: 1, color: unrealizedColor, fontWeight: '800' }}>
                      {formatPnl(unrealized)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          <TouchableOpacity
            style={styles.closedTradeHeader}
            onPress={() => setClosedExpanded(!closedExpanded)}
          >
            <View>
              <Text style={styles.sectionTitle}>Closed trades</Text>
              <Text style={styles.sectionDescription}>{closedTrades.length} closed trades in this period.</Text>
            </View>
            <Text style={{ color: '#2563eb', fontWeight: '800', fontSize: 12 }}>
              {closedExpanded ? 'Collapse' : 'Expand'}
            </Text>
          </TouchableOpacity>

          {closedExpanded && closedTrades.length === 0 && (
            <Text style={styles.emptyState}>No closed trades in this period.</Text>
          )}

          {closedExpanded && (
            <View style={styles.tableWrapper}>
              {closedTrades.map((trade) => {
                const pnl = Number(trade.pnl || 0);
                const pnlColor = pnl >= 0 ? '#16a34a' : '#dc2626';
                return (
                  <View key={trade.id} style={styles.closedTradeRow}>
                    <View style={styles.closedTradeRowExpanded}>
                      <View style={{ flexDirection: 'row', gap: 12 }}>
                        <Text style={{ flex: 1, fontWeight: '900' }}>{trade.ticker}</Text>
                        <Text style={{ flex: 1, color: trade.direction === 'buy' ? '#166534' : '#991b1b', fontWeight: '800' }}>
                          {trade.direction.toUpperCase()}
                        </Text>
                        <Text style={{ flex: 1, color: pnlColor }}>{formatPnl(pnl)}</Text>
                        <Text style={{ flex: 1, color: '#64748b' }}>
                          {trade.closed_at ? new Date(trade.closed_at).toLocaleDateString() : '—'}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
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
