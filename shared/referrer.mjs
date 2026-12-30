// Group subdomains, including on blog platforms. This is a display grouping,
// not a public suffix resolver or a way to identify a particular publisher.
export function groupDomain(host) {
  if (typeof host !== 'string' || host.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24}|xn--[a-z0-9-]{2,55})$/.test(host)) return 'unknown';
  const parts = host.split('.');
  const multi = /^(ac|co|ne|or|go|ed|gr|lg|ad|com|net|org|gov|edu)\.[a-z]{2}$/.test(parts.slice(-2).join('.'));
  const domain = parts.slice(multi ? -3 : -2).join('.');
  if (parts.length < (multi ? 3 : 2) || domain.length > 100 ||
      /\.(local|internal|localhost|home|lan)$/.test(domain)) return 'unknown';
  if (domain === 'viuk-light.org') return 'internal';
  if (['ninja-dsp.com','shinobi.jp'].includes(domain)) return 'relay';
  return domain;
}

export function referrerGroup(value) {
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol)) return groupDomain(url.hostname);
  } catch { /* Missing or withheld by browser. */ }
  return 'unknown';
}
