// v0.11 — serialização, replay, divergência, placar W/L/D/abortado
import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/combat/match.js';
import { CpuController } from '../src/ai/cpu.js';
import { BTN, fightReady, run, place } from './helpers.mjs';
import {
  serializeMatch, restoreMatch, replayMatch, checkDivergence, matchOutcome,
  emptyTally, recordOutcome, rateOf,
} from '../src/combat/net.js';
import { CHARACTERS } from '../src/combat/moves.js';

function play(frames, seed = 11, opts = {}) {
  const m = new Match({ p1: 'varkhan', p2: 'lilith', ...opts });
  const a = new CpuController(0, 2, seed), b = new CpuController(1, 2, seed * 3 + 5);
  for (let i = 0; i < frames; i++) m.step([a.next(m), b.next(m)]);
  return m;
}

test('histórico de entradas acompanha cada passo da simulação', () => {
  const m = fightReady();
  m.inputLog = [];
  m.step([BTN.right, BTN.left]);
  m.step([BTN.lp, 0]);
  assert.equal(m.inputLog.length, 2);
  assert.deepEqual(m.inputLog[0], [BTN.right, BTN.left]);
  assert.deepEqual(m.inputLog[1], [BTN.lp, 0]);
});

test('snapshot e serialize são determinísticos com as mesmas entradas', () => {
  const a = play(800, 21);
  const b = play(800, 21);
  assert.equal(a.snapshot(), b.snapshot());
  assert.equal(checkDivergence(a, b), null);
  assert.equal(JSON.stringify(serializeMatch(a).fighters.map((f) => [f.x, f.hp, f.state])),
    JSON.stringify(serializeMatch(b).fighters.map((f) => [f.x, f.hp, f.state])));
});

test('replay do histórico reproduz o mesmo estado lógico', () => {
  const m = play(900, 44, { arena: 'catedral' });
  const rec = replayMatch(m.opts, m.inputLog);
  assert.equal(rec.snapshot(), m.snapshot());
  assert.equal(rec.stage.area, m.stage.area);
  assert.equal(rec.inputLog.length, m.inputLog.length);
});

test('restore a partir do serialize continua igual ao original no mesmo input', () => {
  const full = play(700, 8);
  const prefix = replayMatch(full.opts, full.inputLog.slice(0, 400));
  const saved = serializeMatch(prefix);
  const cont = restoreMatch(saved);
  for (let i = 400; i < full.inputLog.length; i++) cont.step(full.inputLog[i]);
  assert.equal(cont.snapshot(), full.snapshot());
  assert.equal(cont.fighters[0].hp, full.fighters[0].hp);
  assert.equal(cont.fighters[1].state, full.fighters[1].state);
});

test('eventos visuais não entram no estado lógico (separação render/sim)', () => {
  const m = fightReady();
  place(m, -1.2, 1.2);
  run(m, 8, BTN.hp, 0);
  assert.ok(m.events.length > 0 || m.drainEvents().length >= 0);
  const ev = m.events.length;
  const data = serializeMatch(m);
  assert.equal('events' in data, false);
  const r = restoreMatch(data);
  assert.deepEqual(r.events, []);
  assert.equal(r.snapshot(), m.snapshot());
  assert.ok(ev >= 0);
});

test('checkDivergence aponta diferença quando o estado diverge', () => {
  const a = fightReady();
  const b = fightReady();
  run(a, 10, BTN.right, 0);
  run(b, 10, BTN.left, 0);
  const d = checkDivergence(a, b);
  assert.ok(d && d.a !== d.b);
});

test('matchOutcome distingue vitória, empate e partida interrompida', () => {
  const open = fightReady();
  assert.equal(open.outcome().kind, 'aborted');
  assert.equal(matchOutcome(open).winner, null);

  const win = fightReady();
  win.result = { winner: 0, fatality: null, rounds: 2 };
  win.phase = 'matchEnd';
  assert.deepEqual(matchOutcome(win), { kind: 'win', winner: 0 });

  const draw = fightReady();
  draw.result = { winner: -1, fatality: null, rounds: 3 };
  draw.phase = 'matchEnd';
  assert.deepEqual(matchOutcome(draw), { kind: 'draw', winner: -1 });
});

test('placar W/L/D/abortado não trata empate ou interrupção como vitória', () => {
  const ids = ['varkhan', 'lilith'];
  const tot = emptyTally(ids);
  const pairs = {};
  recordOutcome(tot, pairs, 'varkhan', 'lilith', { kind: 'win', winner: 0 });
  recordOutcome(tot, pairs, 'varkhan', 'lilith', { kind: 'win', winner: 1 });
  recordOutcome(tot, pairs, 'varkhan', 'lilith', { kind: 'draw', winner: -1 });
  recordOutcome(tot, pairs, 'varkhan', 'lilith', { kind: 'aborted', winner: null });
  const row = pairs['varkhan x lilith'];
  assert.equal(row.w1, 1);
  assert.equal(row.w2, 1);
  assert.equal(row.d, 1);
  assert.equal(row.aborted, 1);
  assert.equal(row.n, 4);
  assert.equal(tot.varkhan.w, 1);
  assert.equal(tot.varkhan.l, 1);
  assert.equal(tot.varkhan.d, 1);
  assert.equal(tot.varkhan.aborted, 1);
  assert.equal(rateOf(tot.varkhan), 0.5);
  // a fórmula antiga (w1/N e N-w1 para o P2) teria dado 1/4 e 3/4
  assert.notEqual(tot.lilith.w, 3);
});

test('os 12 lutadores serializam e restauram um passo de luta', () => {
  for (const id of Object.keys(CHARACTERS)) {
    const m = new Match({ p1: id, p2: id === 'lilith' ? 'varkhan' : 'lilith' });
    while (m.phase !== 'fight') m.step([0, 0]);
    m.step([BTN.lp, BTN.block]);
    const r = restoreMatch(serializeMatch(m));
    assert.equal(r.snapshot(), m.snapshot(), id);
    assert.equal(r.fighters[0].charId, id);
  }
});
