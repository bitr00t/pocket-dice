import { useEffect, useState } from 'react';
import { load, save } from './storage';

export type Theme = 'light' | 'dark';

const initialTheme = (): Theme => {
  const stored = load('theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export function useTheme() {
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.mode = theme;
    // Colors the Android status bar to match.
    const background = getComputedStyle(document.documentElement).getPropertyValue('--table');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background.trim());
  }, [theme]);

  const choose = (next: Theme) => {
    setTheme(next);
    save('theme', next);
  };
  return [theme, choose] as const;
}
