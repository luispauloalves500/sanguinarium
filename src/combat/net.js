// Preparação para P2P / rollback: estado lógico serializável, histórico de entradas,
// verificação de divergência e reprodução determinística.
// Eventos emitidos (sangue, sons, VFX) NÃO entram no estado lógico — são só visuais.
import { Match, createFighter } from './match.js';
import { getMove } from './moves.js';
import { InputBuffer } from './input.js';

const SKIP_FIGHTER = new Set(['ch', 'inp', 'move']);

function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }

function packFighter(f) {
  const o = {};
  for (const k of Object.keys(f)) {
    if (SKIP_FIGHTER.has(k)) continue;
    o[k] = f[k];
  }
  o.moveId = f.move && f.move.id ? f.move.id : null;
  o.inp = { bits: f.inp.bits.slice(), digits: f.inp.digits.slice(), total: f.inp.total };
  return clone(o);
}

function unpackFighter(f, o) {
  const data = clone(o);
  const moveId = data.moveId;
  const inp = data.inp;
  delete data.moveId;
  delete data.inp;
  delete data.ch;
  Object.assign(f, data);
  f.inp = f.inp || new InputBuffer();
  f.inp.bits = (inp && inp.bits) ? inp.bits.slice() : [];
  f.inp.digits = (inp && inp.digits) ? inp.digits.slice() : [];
  f.inp.total = (inp && inp.total) || 0;
  f.move = moveId ? getMove(f.charId, moveId) : null;
}

export function serializeMatch(m) {
  return {
    opts: clone(m.opts),
    frame: m.frame,
    pf: m.pf,
    phase: m.phase,
    round: m.round,
    result: clone(m.result),
    finishWinner: m.finishWinner,
    timer: m.timer,
    timerAcc: m.timerAcc,
    koLoser: m.koLoser,
    hitstop: m.hitstop,
    projId: m.projId || 0,
    projectiles: clone(m.projectiles),
    cine: clone(m.cine),
    fatal: clone(m.fatal),
    stage: clone(m.stage),
    fighters: m.fighters.map(packFighter),
    inputLog: m.inputLog ? m.inputLog.map((p) => [p[0], p[1]]) : [],
  };
}

export function applyState(m, data) {
  m.opts = clone(data.opts);
  m.frame = data.frame;
  m.pf = data.pf;
  m.phase = data.phase;
  m.round = data.round;
  m.result = clone(data.result);
  m.finishWinner = data.finishWinner;
  m.timer = data.timer;
  m.timerAcc = data.timerAcc;
  m.koLoser = data.koLoser;
  m.hitstop = data.hitstop;
  m.projId = data.projId || 0;
  m.projectiles = clone(data.projectiles) || [];
  m.cine = clone(data.cine);
  m.fatal = clone(data.fatal);
  if (data.stage) Object.assign(m.stage, clone(data.stage));
  if (data.fighters) {
    for (let i = 0; i < m.fighters.length; i++) unpackFighter(m.fighters[i], data.fighters[i]);
  }
  m.inputLog = (data.inputLog || []).map((p) => [p[0], p[1]]);
  // eventos visuais não fazem parte do estado lógico
  m.events = [];
  return m;
}

export function restoreMatch(data) {
  const m = new Match(data.opts || {});
  // se o elenco mudou, recria os lutadores antes de aplicar o estado
  if (data.fighters && (m.fighters[0].charId !== data.fighters[0].charId || m.fighters[1].charId !== data.fighters[1].charId)) {
    m.fighters = [createFighter(0, data.fighters[0].charId), createFighter(1, data.fighters[1].charId)];
  }
  return applyState(m, data);
}

// Classifica o término de uma partida: win / draw / aborted.
// winner: 0, 1, -1 (empate) ou null (interrompida).
export function matchOutcome(m) {
  if (!m || m.phase !== 'matchEnd' || !m.result) return { kind: 'aborted', winner: null };
  const w = m.result.winner;
  if (w === -1) return { kind: 'draw', winner: -1 };
  if (w === 0 || w === 1) return { kind: 'win', winner: w };
  return { kind: 'aborted', winner: null };
}

export function checkDivergence(a, b) {
  const sa = typeof a === 'string' ? a : a.snapshot();
  const sb = typeof b === 'string' ? b : b.snapshot();
  if (sa === sb) return null;
  return { a: sa, b: sb };
}

export function replayMatch(opts, inputLog) {
  const m = new Match(opts);
  for (let i = 0; i < inputLog.length; i++) {
    const pair = inputLog[i];
    m.step([pair[0] | 0, pair[1] | 0]);
  }
  return m;
}

export function emptyTally(ids) {
  const tot = {};
  for (const id of ids) tot[id] = { w: 0, l: 0, d: 0, aborted: 0, n: 0 };
  return tot;
}

// Atualiza totais e o placar do confronto. Empates e interrupções NÃO viram vitória.
export function recordOutcome(tot, pairs, p1, p2, outcome) {
  const key = `${p1} x ${p2}`;
  if (!pairs[key]) pairs[key] = { w1: 0, w2: 0, d: 0, aborted: 0, n: 0 };
  const row = pairs[key];
  row.n++;
  tot[p1].n++;
  tot[p2].n++;
  if (outcome.kind === 'win' && outcome.winner === 0) {
    row.w1++; tot[p1].w++; tot[p2].l++;
  } else if (outcome.kind === 'win' && outcome.winner === 1) {
    row.w2++; tot[p2].w++; tot[p1].l++;
  } else if (outcome.kind === 'draw') {
    row.d++; tot[p1].d++; tot[p2].d++;
  } else {
    row.aborted++; tot[p1].aborted++; tot[p2].aborted++;
  }
}

export function rateOf(row) {
  const decided = row.w + row.l;
  return decided ? +(row.w / decided).toFixed(3) : null;
}
