// Keep the hub and each series independent. Fall back to this tab in private browsing.
export function hasSeenGuide(key) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      if (window[name].getItem(key)) return true;
    } catch { /* Storage may be blocked. */ }
  }
  return false;
}

export function rememberGuide(key) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      window[name].setItem(key, '1');
      return;
    } catch { /* Try the next store. */ }
  }
}
