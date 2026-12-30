import { createHash } from 'node:crypto';

// Dataset sizes; latest Couples Deep additions: curation-couples-reviewed.json.
export const SERIES_CONTRACTS = Object.freeze({
  couples: { total: 149, levels: {1: 51, 2: 49, 3: 25, 4: 24}, modes: {lite: 116, deep: 33}, sourceCounts: {loves: 42, editorial: 106, "user-provided": 1} },
  family: { total: 166, levels: {1: 38, 2: 45, 3: 49, 4: 34}, sourceCounts: {editorial: 166} },
  friends: { total: 150, levels: {1: 43, 2: 39, 3: 37, 4: 31}, sourceCounts: {editorial: 150} },
  adults: { total: 103 },
  'self-care': { total: 64 },
});

// The historical Family/Friends adaptations keep a separate source contract.
export const US_CONTRACT = Object.freeze({ total: 380, adapted: 316, family: 166, friends: 150, everyone: 64 });

// Story IDs connect each topic to its illustration and help information.
export const TEENS_STORY_IDS = Object.freeze(['dm', 'job', 'print', 'record', 'call', 'account', 'ticket', 'bike', 'listener']);

export const TEENS_RELEASE_ORDER = Object.freeze([1, 5, 4, 3, 7]);

// User-approved content as of 2026-12-20. Approval applies to the exact set,
// independently of status fields. Only update a digest after a fresh review.
const approvedSha256 = {
  adapted: '5b58bc8a191f68b8649fdbdf264207167c06571a8fdce1c75ca229025d737b15',
  everyone: '4b5d8774090faa2fbe2e5611fbdfd85e9b4e42db2cfa788bfd348fcaa0bd7cc6',
  sync: '45c0c4f14ba1ab281be274947b4a4e09581a55556e6d383abee904ff45575cc7', // approved 2026-12-27
  odd: 'ac73eaad01afd7301b7c828ddba58b24c153f0bd4e426e9b5f3764a8cd389751', // approved 2026-12-27
  clock: 'aadae6d21e82babf6a8d528116dac82aa16faaf071ce5072424b79c5302adbf7', // approved 2026-12-28
  couplesLite: 'cf26acdc4b3c364b0f9e812a9dc825d99336dbe5ff7f7aab6655a1e491a52881',
};

export function matchesApprovedSet(name, records) {
  const content = records.map(({ reviewStatus, ...record }) => record);
  return createHash('sha256').update(JSON.stringify(content)).digest('hex') === approvedSha256[name];
}
