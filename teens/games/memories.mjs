// The same panel may coexist with the scene illustration and two other memories.
export function snapshot(panels, index) {
  const drawing = panels.snapshots[index].replace(/(id="|href="#|url\(#)/g, '$1memory-' + index + '-');
  return `<svg viewBox="0 0 640 200" aria-hidden="true" focusable="false">${drawing}</svg>`;
}

export function lines(text) {
  return text.split('\n').map(line => `<p>${line}</p>`).join('');
}

export function progress(visited) {
  return `<p class="memory-progress" role="status">振り返った場面　${visited.filter(Boolean).length} / ${visited.length}</p>`;
}
