import { groupDomain } from '../shared/referrer.mjs';

const origin = 'https://omoi-for.viuk-light.org';
const headers = { 'Access-Control-Allow-Origin': origin, 'Cache-Control': 'no-store' };
const reply = status => new Response(null, { status, headers });
export const increment = `INSERT INTO ad_referrers(day,landing,domain)
  VALUES (date('now','+9 hours'),?,?)
  ON CONFLICT(day,landing,domain) DO UPDATE SET visits=visits+1`;
export const expire = "DELETE FROM ad_referrers WHERE day < date('now','+9 hours','-29 days')";

export default {
  async scheduled(event, env) {
    await env.DB.prepare(expire).run();
  },
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/visit' || url.search || req.method !== 'POST') return reply(404);
    if (req.headers.get('Origin') !== origin || req.headers.get('DNT') === '1' ||
        req.headers.get('Sec-GPC') === '1') return reply(403);
    const size = Number(req.headers.get('Content-Length'));
    if (!(size > 0 && size <= 128) || req.headers.get('Content-Type')?.split(';')[0] !== 'text/plain') return reply(400);
    const ip = req.headers.get('CF-Connecting-IP');
    if (!ip || !(await env.LIMIT.limit({key:ip})).success) return reply(429);
    const [landing,domain,...rest] = (await req.text()).split(':');
    if (rest.length || !['series','couples'].includes(landing) ||
        !(['unknown','internal','relay'].includes(domain) || groupDomain(domain) === domain)) return reply(400);
    await env.DB.prepare(increment).bind(landing,domain).run();
    return reply(204);
  }
};
