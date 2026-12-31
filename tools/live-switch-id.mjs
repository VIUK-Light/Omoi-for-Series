// 公開側と Worker 側で同じコード・データから同じ識別子を作る。Teens 等の画面だけの変更は許す。
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export function liveSwitchId() {
  const cwd = new URL('../', import.meta.url);
  const files = execFileSync('git', ['ls-files', '-z', '--', 'src', 'shared', 'couples', 'us', 'adults',
    'wrangler.toml', 'tools/prepare-live-switch.mjs', 'tools/live-switch-id.mjs'], {cwd, encoding:'utf8'});
  const hash = createHash('sha256');
  for (const path of files.split('\0').filter(p => /\.(m?js|json|toml)$/.test(p)).sort()) {
    const body = readFileSync(new URL(path,cwd));
    hash.update(path + '\0' + body.length + '\0').update(body);
  }
  return hash.digest('hex');
}

export function releaseMarker() {
  return JSON.stringify({ release:'Omoi for Series v3.1.0', releaseAt:1798729200000,
    liveProtocol:6, liveSwitchId:liveSwitchId() });
}
