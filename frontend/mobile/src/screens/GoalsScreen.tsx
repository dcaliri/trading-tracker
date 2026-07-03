import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { api } from '../../../src/api/client';
import { formatCurrency, formatPercent } from '../../../src/utils/formatters';

interface Goal {
  id: number;
  period_type: string;
  target_pnl: number;
  actual_pnl: number;
  progress_percentage: number;
  pace_pnl: number;
  status: string;
  signal: string;
  achieved: boolean;
}

export default function GoalsScreen() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    period_type: 'weekly',
    target_pnl: '',
    start_date: '',
    end_date: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.get('/goals').then(r => r.data);
      const arr = Array.isArray(data) ? data : [];
      setGoals(arr.map((g: any) => ({
        id: g.id,
        period_type: g.period_type || 'weekly',
        target_pnl: typeof g.target_pnl === 'number' ? g.target_pnl : parseFloat(g.target_pnl || '0'),
        actual_pnl: typeof g.actual_pnl === 'number' ? g.actual_pnl : parseFloat(g.actual_pnl || '0'),
        progress_percentage: typeof g.progress_percentage === 'number' ? g.progress_percentage : parseFloat(g.progress_percentage || '0'),
        pace_pnl: typeof g.pace_pnl === 'number' ? g.pace_pnl : parseFloat(g.pace_pnl || '0'),
        status: g.status || '',
        signal: g.signal || '',
        achieved: !!g.achieved,
      })));
    } catch (err: any) {
      const msg = err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to load goals';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    setError(null);
    if (!form.target_pnl || !form.start_date || !form.end_date) {
      setError('All fields are required.');
      return;
    }

    const target = Number(form.target_pnl);
    if (Number.isNaN(target) || target <= 0) {
      setError('Target P/L must be a positive number.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/goals', {
        goal: {
          period_type: form.period_type,
          target_pnl: target,
          start_date: form.start_date,
          end_date: form.end_date,
        },
      });
      setForm({ period_type: 'weekly', target_pnl: '', start_date: '', end_date: '' });
      load();
    } catch (err: any) {
      setError(err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to create goal');
    } finally {
      setSubmitting(false);
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case 'ahead':
      case 'completed':
        return '#16a34a';
      case 'on_track':
        return '#2563eb';
      case 'behind':
        return '#dc2626';
      default:
        return '#334155';
    }
  };

  if (error) {
    return (
      <ScrollView style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Goals</Text>
        </View>
        <Text style={styles.error}>{error}</Text>
        <TouchableOpacity style={styles.retry} onPress={load}>
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Goals</Text>
        <Text style={styles.subtitle}>Track progress against targets.</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Period type</Text>
            <View style={styles.segment}>
              {(['daily', 'weekly', 'monthly'] as const).map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[styles.segmentButton, form.period_type === item && styles.activeSegment]}
                  onPress={() => setForm({ ...form, period_type: item })}
                >
                  <Text style={[styles.segmentText, form.period_type === item && styles.activeSegmentText]}>
                    {item[0].toUpperCase() + item.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Target P/L</Text>
            <TextInput
              style={styles.input}
              value={form.target_pnl}
              onChangeText={(text) => setForm({ ...form, target_pnl: text })}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Start date</Text>
            <TextInput
              style={styles.input}
              value={form.start_date}
              onChangeText={(text) => setForm({ ...form, start_date: text })}
              placeholder="2026-01-01"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>End date</Text>
            <TextInput
              style={styles.input}
              value={form.end_date}
              onChangeText={(text) => setForm({ ...form, end_date: text })}
              placeholder="2026-01-07"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submit, submitting && styles.submitDisabled]}
          onPress={handleCreate}
          disabled={submitting}
        >
          <Text style={styles.submitText}>{submitting ? 'Creating...' : 'Create goal'}</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={styles.empty}>Loading...</Text>
      ) : (
        goals.map((goal) => {
          const periodType = typeof goal.period_type === 'string' && goal.period_type.length > 0 ? goal.period_type : 'Goal';
          const status = typeof goal.status === 'string' ? goal.status : '';
          return (
            <View key={goal.id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.goalTitle}>{periodType[0].toUpperCase() + periodType.slice(1)} goal</Text>
                <View style={[styles.badge, { backgroundColor: statusColor(status) + '20' }]}>
                  <Text style={[styles.badgeText, { color: statusColor(status) }]}>
                    {goal.signal || status}
                  </Text>
                </View>
              </View>
              <Text style={styles.target}>Target {formatCurrency(goal.target_pnl)}</Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(goal.progress_percentage, 100)}%`,
                      backgroundColor: statusColor(status),
                    },
                  ]}
                />
              </View>
              <View style={styles.metrics}>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Actual</Text>
                  <Text style={styles.metricValue}>{formatCurrency(goal.actual_pnl)}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Progress</Text>
                  <Text style={styles.metricValue}>{formatPercent(goal.progress_percentage)}</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Pace</Text>
                  <Text style={[styles.metricValue, { color: goal.pace_pnl >= 0 ? '#16a34a' : '#dc2626' }]}>
                    {goal.pace_pnl >= 0 ? '+' : ''}{formatCurrency(goal.pace_pnl)}
                  </Text>
                </View>
              </View>
            </View>
          );
        })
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
    marginBottom: 16,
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
    gap: 12,
  },
  goalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    fontWeight: '900',
    fontSize: 12,
  },
  target: {
    color: '#64748b',
    fontSize: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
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
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    overflow: 'hidden',
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  activeSegment: {
    backgroundColor: '#2563eb',
  },
  segmentText: {
    fontWeight: '800',
    color: '#0f172a',
  },
  activeSegmentText: {
    color: '#ffffff',
  },
  submit: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 15,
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
});
