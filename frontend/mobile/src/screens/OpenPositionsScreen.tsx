import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useOpenPositions } from '../../../src/hooks/useOpenPositions';
import { formatDuration, formatPercent, formatPnl, formatPrice } from '../../../src/utils/formatters';

export default function OpenPositionsScreen() {
  const { positions, loading, error, reload } = useOpenPositions();
  const [closingId, setClosingId] = useState<number | null>(null);
  const [exitPrice, setExitPrice] = useState('');
  const [fees, setFees] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const badgeStyle = (rec: string | null) => {
    switch (rec) {
      case 'take_profit':
        return { backgroundColor: '#dcfce7', color: '#166534' };
      case 'stop_loss':
        return { backgroundColor: '#fee2e2', color: '#991b1b' };
      case 'review':
        return { backgroundColor: '#fef9c3', color: '#854d0e' };
      default:
        return { backgroundColor: '#dbeafe', color: '#1d4ed8' };
    }
  };

  const handleClose = async () => {
    if (closingId === null) return;
    const exit = Number(exitPrice);
    const fee = Number(fees || 0);

    if (exit <= 0 || fee < 0) {
      Alert.alert('Invalid', 'Exit price must be positive.');
      return;
    }

    setSubmitting(true);
    try {
      await (await import('../../../src/api/client')).api.post(`/trades/${closingId}/close`, {
        trade: { exit_price: exit, fees: fee },
      });
      setClosingId(null);
      setExitPrice('');
      setFees('');
      reload();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.errors?.join(', ') ?? 'Failed to close trade');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.page}>
        <Text style={styles.empty}>Loading...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.page}>
        <Text style={styles.error}>{error}</Text>
        <TouchableOpacity style={styles.retry} onPress={reload}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Open Positions</Text>
        <Text style={styles.subtitle}>
          {positions.length} open position{positions.length === 1 ? '' : 's'}
        </Text>
      </View>

      {positions.length === 0 ? (
        <Text style={styles.empty}>No open positions.</Text>
      ) : (
        positions.map((pos) => (
          <View key={pos.trade.id} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.ticker}>{pos.trade.ticker}</Text>
              <Text style={[styles.badge, badgeStyle(pos.recommendation)]}>
                {pos.recommendation ? pos.recommendation.replace('_', ' ').toUpperCase() : '—'}
              </Text>
            </View>
            <View style={styles.metrics}>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Direction</Text>
                <Text style={pos.trade.direction === 'buy' ? styles.buy : styles.sell}>
                  {pos.trade.direction.toUpperCase()}
                </Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Qty</Text>
                <Text style={styles.metricValue}>{pos.trade.quantity}</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Entry</Text>
                <Text style={styles.metricValue}>{formatPrice(pos.trade.entry_price)}</Text>
              </View>
            </View>
            <View style={styles.metrics}>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Time Open</Text>
                <Text style={styles.metricValue}>{formatDuration(pos.trade.opened_at)}</Text>
              </View>
            </View>
            <View style={styles.metrics}>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Current</Text>
                <Text style={styles.metricValue}>
                  {pos.current_price != null ? formatPrice(pos.current_price) : '—'}
                </Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Unrealized P/L</Text>
                <Text style={{ color: (pos.unrealized_pnl || 0) >= 0 ? '#16a34a' : '#dc2626' }}>
                  {formatPnl(pos.unrealized_pnl)}
                </Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>% P/L</Text>
                <Text style={{ color: (pos.unrealized_pnl_percent || 0) >= 0 ? '#16a34a' : '#dc2626' }}>
                  {formatPercent(pos.unrealized_pnl_percent)}
                </Text>
              </View>
            </View>

            {closingId === pos.trade.id ? (
              <View style={styles.closeForm}>
                <View style={styles.field}>
                  <Text style={styles.label}>Exit price</Text>
                  <TextInput
                    style={styles.input}
                    value={exitPrice}
                    onChangeText={setExitPrice}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.field}>
                  <Text style={styles.label}>Fees</Text>
                  <TextInput
                    style={styles.input}
                    value={fees}
                    onChangeText={setFees}
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.closeActions}>
                  <TouchableOpacity style={[styles.closeButton, styles.primaryButton]} onPress={handleClose} disabled={submitting}>
                    <Text style={styles.closeButtonText}>{submitting ? 'Closing...' : 'Close'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.closeButton, styles.ghostButton]}
                    onPress={() => {
                      setClosingId(null);
                      setExitPrice('');
                      setFees('');
                    }}
                  >
                    <Text style={styles.ghostButtonText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.closeTrigger}
                onPress={() => setClosingId(pos.trade.id)}
              >
                <Text style={styles.closeTriggerText}>Close position</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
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
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  empty: {
    color: '#64748b',
    textAlign: 'center',
    marginTop: 32,
  },
  error: {
    color: '#991b1b',
    marginBottom: 12,
  },
  retry: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  retryText: {
    color: '#ffffff',
    fontWeight: '800',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticker: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0f172a',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontWeight: '900',
    fontSize: 12,
    overflow: 'hidden',
  },
  metrics: {
    flexDirection: 'row',
    gap: 12,
  },
  metric: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  buy: {
    color: '#166534',
    fontWeight: '800',
  },
  sell: {
    color: '#991b1b',
    fontWeight: '800',
  },
  closeForm: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  field: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '700',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: 14,
  },
  closeActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    width: '100%',
  },
  closeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#2563eb',
  },
  ghostButton: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  ghostButtonText: {
    color: '#0f172a',
    fontWeight: '800',
  },
  closeButtonText: {
    color: '#ffffff',
    fontWeight: '800',
  },
  closeTrigger: {
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  closeTriggerText: {
    color: '#ffffff',
    fontWeight: '800',
  },
});
