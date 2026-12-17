import { useCallback, useState } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [stored, setStored] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback((next: T | ((prev: T) => T)) => {
    setStored(prev => {
      const value = (typeof next === 'function' ? (next as (p: T) => T)(prev) : next);
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch {}
      return value;
    });
  }, [key]);

  const remove = useCallback(() => {
    setStored(initialValue);
    try {
      window.localStorage.removeItem(key);
    } catch {}
  }, [key, initialValue]);

  return [stored, setValue, remove] as const;
}