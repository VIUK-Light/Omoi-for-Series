const GUIDE_TTL_MS = 24 * 60 * 60 * 1000;

// Keep the hub and each series independent. Fall back to this tab in private browsing.
export function hasSeenGuide(key) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[name];
      const value = storage.getItem(key);
      if (value === null) continue;
      const completedAt = Number(value);
      const age = Date.now() - completedAt;
      if (Number.isSafeInteger(completedAt) && age >= 0 && age < GUIDE_TTL_MS) return true;
      // Discard expired or invalid timestamps, including the old permanent '1' flag.
      storage.removeItem(key);
    } catch { /* Storage may be blocked. */ }
  }
  return false;
}

export function rememberGuide(key) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      window[name].setItem(key, String(Date.now()));
      return;
    } catch { /* Try the next store. */ }
  }
}
