// 時刻指定を行うときだけ、確認済みの v4 の実装をビルド用ディレクトリに用意する。
import { execFileSync } from 'node:child_process';
import { releaseMarker } from './live-switch-id.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { LIVE_PROTOCOL } from '../shared/live-spec.mjs';

const previous = 'cbe3756d4a1c55ecc2c56ba1662380c2c979e2f4';
const root = new URL('../', import.meta.url);
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 24 * 1024 * 1024 });

if (LIVE_PROTOCOL !== 6 || !git('show', previous + ':wrangler.toml').equals(readFileSync(new URL('wrangler.toml', root)))) {
  throw new Error('通信仕様または本番バインディングが変更されています。切替前に旧版との互換性を確認してください。');
}
const out = new URL('.wrangler/live-v4/', root);
const source = git('archive', '--format=tar', previous, '--', 'src', 'shared', 'us', 'couples', 'adults');
mkdirSync(out, {recursive: true});
execFileSync('tar', ['-xf', '-'], { cwd: out, input: source });
const { LIVE_PROTOCOL: before } = await import(new URL('shared/live-spec.mjs', out));
if (before !== 4) throw new Error('指定した旧版は通信仕様4ではありません。');
writeFileSync(new URL('ready.mjs',out), 'export default ' + JSON.stringify(releaseMarker()) + ';\n');
console.log('Omoi for Live 4 → 6', previous);
