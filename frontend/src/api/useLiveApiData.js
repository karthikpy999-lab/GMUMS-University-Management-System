import { useEffect } from 'react';
import { useApiData } from './useApiData';
import { DEMO_MODE } from '../config/runtime';

export function useLiveApiData(path, fallback, mapper, options = {}) {
  const { intervalMs = 30000, enabled = true } = options;
  const result = useApiData(path, fallback, mapper);

  useEffect(() => {
    if (DEMO_MODE || !enabled || !path || !intervalMs) return undefined;
    const timer = window.setInterval(() => {
      result.refresh();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [DEMO_MODE, enabled, intervalMs, path, result.refresh]);

  return result;
}
