// Read-only, also runnable before merging. An older Worker cannot safely run
// the new Us rules or enforce the new Couples filter.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLiveProtocol, liveApiBase } from '../shared/live-api.mjs';
import { liveSwitchId } from './live-switch-id.mjs';
import { RELEASE_AT } from './stage-new-year.mjs';
import { LIVE_PROTOCOL } from '../shared/live-spec.mjs';

export function releaseIssues({ pages, mode, config, timed = false, now = Date.now() }) {
  const issues = [];
  if (pages !== 'workflow') {
    issues.push('GitHub Pages の公開元を GitHub Actions にしてください。ブランチ配信には生成済みPDFが含まれません。');
  }
  if (mode !== 'initial' && mode !== 'enabled') {
    issues.push('リポジトリ変数 OMOI_PRINT_PAGES を確認してください。初回は initial、配信後は enabled です。');
  }
  if (!config) {
    issues.push('本番の Omoi Live 設定を取得できません。');
  } else {
    if (timed && now < RELEASE_AT) {
      if (config.liveProtocol !== 4 || config.nextLiveProtocol !== LIVE_PROTOCOL || config.releaseAt !== RELEASE_AT || config.liveSwitchId !== liveSwitchId()) {
        issues.push('本番の旧版・次の通信仕様・切替日時・Worker識別子が予約と一致しません。');
      }
    } else if (checkLiveProtocol(config)) {
      const actual = Number.isSafeInteger(config.liveProtocol) ? config.liveProtocol : '不明';
      issues.push(`Omoi Live の通信仕様が不一致です（画面 ${LIVE_PROTOCOL}、本番 Worker ${actual}）。同じ版の Worker を先に配信してください。`);
    }
    if (config.turnstileEnabled !== true || typeof config.turnstileSiteKey !== 'string' || !config.turnstileSiteKey.trim()) {
      issues.push('本番の Turnstile の有効化とサイトキーを確認してください。');
    }
  }
  return issues;
}

function github(...args) {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    console.error('GitHub の設定を取得できません。gh の認証と読み取り権限を確認してください。');
    return null;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const hostname = readFileSync(new URL('../CNAME', import.meta.url), 'utf8').trim();
  const api = liveApiBase({ page: { hostname } });
  const response = await fetch(api + '/api/config', {
    headers: { Origin: 'https://' + hostname }, cache: 'no-store',
    redirect: 'error', signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  const config = response?.ok ? await response.json().catch(() => null) : null;
  const pages = github('api', 'repos/{owner}/{repo}/pages', '--jq', '.build_type');
  const mode = process.env.OMOI_PRINT_PAGES ?? github('variable', 'get', 'OMOI_PRINT_PAGES');
  const issues = releaseIssues({ pages, mode, config, timed: process.argv.includes('--timed') });
  const summary = issues.length
    ? '公開前に必要な対応\n\n' + issues.map(issue => '- ' + issue).join('\n')
    : `GitHub Pages (Actions) ・印刷版の配信設定・Omoi Live (仕様 ${LIVE_PROTOCOL}) ・Turnstile を確認しました。`;
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, '## ' + summary + '\n');
  if (issues.length && !process.argv.includes('--report-only')) process.exitCode = 1;
}
