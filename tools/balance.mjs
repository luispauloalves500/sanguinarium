// Estatísticas de balanceamento CPU x CPU.
// Uso: node tools/balance.mjs [partidas por par] [dificuldade|all]
// Conta separadamente vitórias, derrotas, empates e partidas interrompidas.
// Taxa de vitória = W / (W+L), ignorando empates e interrupções.
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Match } from '../src/combat/match.js';
import { CpuController } from '../src/ai/cpu.js';
import { CHARACTERS } from '../src/combat/moves.js';
import { matchOutcome, emptyTally, recordOutcome, rateOf } from '../src/combat/net.js';

const IDS = Object.keys(CHARACTERS);
const FRAME_CAP = 60 * 60 * 12;
const ARENAS = ['coliseu', 'catedral', 'templo', 'forja'];

export function playOne(p1, p2, diff, seed, arena) {
  const m = new Match({ p1, p2, arena });
  const a = new CpuController(0, diff, seed * 7 + 11);
  const b = new CpuController(1, diff, seed * 31 + 3);
  let n = 0;
  while (m.phase !== 'matchEnd' && n < FRAME_CAP) { m.step([a.next(m), b.next(m)]); n++; }
  return { outcome: matchOutcome(m), frames: n, arena };
}

export function runBalance({ n = 10, diff = 2, arenas = ARENAS } = {}) {
  const tot = emptyTally(IDS);
  const pairs = {};
  let s = 0;
  for (const p1 of IDS) for (const p2 of IDS) {
    if (p1 === p2) continue;
    for (let k = 0; k < n; k++, s++) {
      const arena = arenas[k % arenas.length];
      const { outcome } = playOne(p1, p2, diff, s, arena);
      recordOutcome(tot, pairs, p1, p2, outcome);
    }
  }
  const total = {};
  for (const [id, row] of Object.entries(tot)) {
    total[id] = { ...row, wr: rateOf(row) };
  }
  const pairOut = {};
  for (const [k, row] of Object.entries(pairs)) {
    const decided = row.w1 + row.w2;
    pairOut[k] = { ...row, wr1: decided ? +(row.w1 / decided).toFixed(3) : null };
  }
  return { difficulty: diff, n, arenas, pairs: pairOut, total };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const N = +(process.argv[2] || 10);
  const dArg = process.argv[3] == null ? '2' : String(process.argv[3]);
  const diffs = dArg === 'all' ? [0, 1, 2, 3, 4] : [+dArg];
  const out = {};
  for (const d of diffs) {
    const r = runBalance({ n: N, diff: d });
    out[d] = r;
    console.error('diff', d, 'TOTAL', JSON.stringify(r.total));
  }
  console.log(JSON.stringify(diffs.length === 1 ? out[diffs[0]] : out, null, 1));
}
