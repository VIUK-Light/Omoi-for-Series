// ナビゲーション種別の判定。ふつうの移動（リンクを踏む、ブックマークから開く）と
// 再読み込みを区別し、再読み込みのときだけ保存済みの状態を復元するためのヘルパ。
export function navigationType() {
  try {
    const entries = performance.getEntriesByType('navigation');
    if (entries && entries.length) return entries[0].type;
  } catch { /* ignore */ }
  // 古いブラウザ向けのフォールバック。
  try {
    if (typeof performance !== 'undefined' && performance.navigation) {
      const type = performance.navigation.type;
      if (type === 1) return 'reload';
      if (type === 2) return 'back_forward';
      return 'navigate';
    }
  } catch { /* ignore */ }
  return 'navigate';
}

export function isReloadNavigation() {
  return navigationType() === 'reload';
}
