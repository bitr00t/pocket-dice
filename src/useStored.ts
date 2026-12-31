import { useEffect, useState } from 'react';
import { load, save } from './storage';

/** State that survives closing the app. `parse` returns null for unusable data. */
export function useStored<T>(key: string, initial: T, parse: (data: unknown) => T | null) {
  const [value, setValue] = useState<T>(() => parse(load(key)) ?? initial);
  useEffect(() => save(key, value), [key, value]);
  return [value, setValue] as const;
}

export const oneOf =
  <T extends string | number>(options: readonly T[]) =>
  (data: unknown): T | null =>
    options.find((option) => option === data) ?? null;

export const integer =
  (min: number, max: number) =>
  (data: unknown): number | null =>
    Number.isInteger(data) && (data as number) >= min && (data as number) <= max
      ? (data as number)
      : null;

export const text = (data: unknown): string | null => (typeof data === 'string' ? data : null);

export const bool = (data: unknown): boolean | null => (typeof data === 'boolean' ? data : null);
