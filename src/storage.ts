const PREFIX = 'pocket-dice:';

/** Storage can be blocked or hold outdated data. The app works without it. */
export function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null');
  } catch {
    return null;
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Nothing to do: the choice lasts until the app is closed.
  }
}
