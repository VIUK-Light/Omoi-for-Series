import { isDevelopmentHost, isPrivateLanHost } from './question-engine.mjs';

// GitHub Pages serves the official website. The existing Worker handles both
// HTTPS and WebSocket traffic. Invitation links must not redirect credentials.
export function liveApiBase({ allowOverride = false, page = location } = {}) {
  if (page.hostname === 'omoi-for.viuk-light.org') return 'https://omoi-for-us-online.omoi-live.workers.dev';
  const local = isDevelopmentHost(page) || isPrivateLanHost(page);
  if (!local) return '';
  const localWorker = `${page.protocol}//${page.hostname}:8790`;
  const api = allowOverride && new URLSearchParams(page.search).get('api');
  if (api === 'auto') return localWorker;
  if (api) {
    try {
      const override = new URL(api);
      if (override.protocol === 'https:' || (override.protocol === 'http:' && (isDevelopmentHost(override) || isPrivateLanHost(override)))) {
        return override.origin;
      }
    } catch { /* Fall through to the normal development server. */ }
  }
  return page.port && page.port !== '8790' ? localWorker : '';
}

export function checkLiveProtocol(config) {
  if (!config) return '参加の確認を読み込めませんでした。';
  return config.liveProtocol === 3 ? '' : 'Omoi Liveを更新中です。しばらくしてから、もう一度お試しください。';
}
