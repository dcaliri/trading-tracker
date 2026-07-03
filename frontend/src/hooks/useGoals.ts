import { useEffect, useState } from 'react';
import { goalsApi } from '../api/client';

export function useGoals() {
  const [goals, setGoals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await goalsApi.list();
      setGoals(data);
    } catch (err: any) {
      setError(err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to load goals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    goalsApi
      .list()
      .then((data) => {
        if (!cancelled) {
          setGoals(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.response?.data?.errors?.join?.(', ') || err?.message || 'Failed to load goals');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const createGoal = async (goal: any) => {
    const created = await goalsApi.create(goal);
    setGoals((prev) => [...prev, created]);
    setError(null);
    return created;
  };

  return { goals, loading, error, createGoal, reload: load };
}
