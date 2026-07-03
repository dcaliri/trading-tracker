import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../../../src/api/client';

type Direction = 'buy' | 'sell';

export default function TradesScreen() {
  const [ticker, setTicker] = useState('');
  const [direction, setDirection] = useState<Direction>('buy');
  const [quantity, setQuantity] = useState('');
  const [entryPrice, setEntryPrice] = useState('');
  const [openedAt, setOpenedAt] = useState(new Date().toISOString().slice(0, 16));
  const [broker, setBroker] = useState('IBKR');
  const [notes, setNotes] = useState('');
  const [externalId, setExternalId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setSuccess(null);
    if (!ticker || !broker || !quantity || !entryPrice || !openedAt) {
      setError('All required fields must be filled.');
      return;
    }

    const qty = Number(quantity);
    const entry = Number(entryPrice);
    const date = new Date(openedAt);

    if (qty <= 0 || entry <= 0 || Number.isNaN(date.getTime())) {
      setError('Invalid numeric values.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/trades', {
        trade: {
          ticker: ticker.toUpperCase(),
          direction,
          quantity: qty,
          entry_price: entry,
          opened_at: date.toISOString(),
          broker,
          notes: notes || null,
          external_id: externalId || null,
        },
      });
      setSuccess('Trade created.');
      setTicker('');
      setQuantity('');
      setEntryPrice('');
      setOpenedAt(new Date().toISOString().slice(0, 16));
      setBroker('IBKR');
      setNotes('');
      setExternalId('');
    } catch (err: any) {
      setError(err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to create trade');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.page}>
      <View style={styles.header}>
        <Text style={styles.title}>Add Trade</Text>
        <Text style={styles.subtitle}>Create a new open position.</Text>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}
      {success && <Text style={styles.success}>{success}</Text>}

      <View style={styles.form}>
        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Ticker</Text>
            <TextInput
              style={styles.input}
              value={ticker}
              onChangeText={(text) => setTicker(text.toUpperCase())}
              placeholder="AAPL"
              autoCapitalize="characters"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Direction</Text>
            <View style={styles.segment}>
              <TouchableOpacity
                style={[styles.segmentButton, direction === 'buy' && styles.activeSegment]}
                onPress={() => setDirection('buy')}
              >
                <Text style={[styles.segmentText, direction === 'buy' && styles.activeSegmentText]}>Buy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentButton, direction === 'sell' && styles.activeSegment]}
                onPress={() => setDirection('sell')}
              >
                <Text style={[styles.segmentText, direction === 'sell' && styles.activeSegmentText]}>Sell</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Quantity</Text>
            <TextInput
              style={styles.input}
              value={quantity}
              onChangeText={setQuantity}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Entry price</Text>
            <TextInput
              style={styles.input}
              value={entryPrice}
              onChangeText={setEntryPrice}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.field}>
            <Text style={styles.label}>Opened at</Text>
            <TextInput
              style={styles.input}
              value={openedAt}
              onChangeText={setOpenedAt}
              placeholder="2026-01-01T10:00"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Broker</Text>
            <TextInput
              style={styles.input}
              value={broker}
              onChangeText={setBroker}
              placeholder="Interactive Brokers"
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>External ID</Text>
          <TextInput
            style={styles.input}
            value={externalId}
            onChangeText={setExternalId}
            placeholder="Optional"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Optional trade notes"
            multiline
            numberOfLines={4}
          />
        </View>

        <TouchableOpacity
          style={[styles.submit, loading && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitText}>{loading ? 'Saving...' : 'Create trade'}</Text>
        </TouchableOpacity>
      </View>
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
  form: {
    gap: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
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
  textarea: {
    height: 100,
    textAlignVertical: 'top',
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
  error: {
    color: '#991b1b',
    marginBottom: 12,
  },
  success: {
    color: '#166534',
    marginBottom: 12,
  },
});
