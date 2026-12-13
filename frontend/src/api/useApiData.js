import { useCallback, useEffect, useState } from 'react';
import { api } from './client';
import { DEMO_MODE } from '../config/runtime';

const emptyShape = (fallback) => {
  if (DEMO_MODE) return fallback;
  if (Array.isArray(fallback)) return [];
  if (fallback && typeof fallback === 'object') return { ...fallback };
  return fallback ?? null;
};

const hasContent = (value) => {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') {
    return Object.values(value).some((entry) => {
      if (entry && typeof entry === 'object') return hasContent(entry);
      return entry !== null && entry !== undefined && entry !== '' && entry !== 0;
    });
  }
  return value !== '';
};

const mapResult = (result, mapper) => {
  if (result === null || result === undefined || !mapper) return result;
  return Array.isArray(result) ? result.map(mapper) : mapper(result);
};

export function useApiData(path, fallback, mapper) {
  const [data, setData] = useState(() => emptyShape(fallback));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [source, setSource] = useState('pending');
  const [status, setStatus] = useState(DEMO_MODE ? 'demo' : 'loading');

  const refresh = useCallback(async () => {
    if (DEMO_MODE) {
      const demoData = fallback ?? emptyShape(fallback);
      setData(demoData);
      setError(null);
      setSource('demo');
      setStatus('demo');
      setLoading(false);
      return demoData;
    }

    if (!path) {
      const emptyData = emptyShape(fallback);
      setData(emptyData);
      setError(null);
      setSource('none');
      setStatus('empty');
      setLoading(false);
      return emptyData;
    }

    setLoading(true);
    setStatus('loading');
    try {
      const result = await api.get(path);
      const mapped = mapResult(result, mapper);
      const nextData = mapped === null || mapped === undefined ? emptyShape(fallback) : mapped;
      setData(nextData);
      setError(null);
      setSource('live');
      setStatus(hasContent(nextData) ? 'success' : 'empty');
      return nextData;
    } catch (requestError) {
      const emptyData = emptyShape(fallback);
      setData(emptyData);
      setError(requestError?.message || 'Unable to load data.');
      setSource('none');
      setStatus('error');
      return emptyData;
    } finally {
      setLoading(false);
    }
  }, [path, DEMO_MODE]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    data,
    setData,
    loading,
    error,
    refresh,
    retry: refresh,
    status,
    source,
    isLoading: loading,
    isError: status === 'error' || Boolean(error),
    isEmpty: status === 'empty',
    isDemo: source === 'demo',
  };
}
