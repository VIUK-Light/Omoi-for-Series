// Keep the hub and each series independent. Fall back to this tab in private browsing.
const GUIDE_INTERVAL_MS = 24 * 60 * 60 * 1000;

export function hasSeenGuide(key, now = Date.now()) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const value = window[name].getItem(key);
      // Old records contain only "1" and cannot establish when the guide was read.
      if (!value || value === '1') continue;
      const seenAt = Number(value);
      const elapsed = now - seenAt;
      if (Number.isSafeInteger(seenAt) && seenAt > 1 && elapsed >= 0 && elapsed < GUIDE_INTERVAL_MS) return true;
    } catch { /* Storage may be blocked. */ }
  }
  return false;
}

export function rememberGuide(key, now = Date.now()) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      window[name].setItem(key, String(now));
      return;
    } catch { /* Try the next store. */ }
  }
}
