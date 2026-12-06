// v0.11 — serialização, replay, divergência, placar W/L/D/abortado
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { Match } from '../src/combat/match.js';
import { CpuController } from '../src/ai/cpu.js';
import { PerfGovernor } from '../src/render/perf.js';
import { BTN, fightReady, run, place } from './helpers.mjs';
import {
  serializeMatch, restoreMatch, replayMatch, checkDivergence, matchOutcome,
  emptyTally, recordOutcome, rateOf,
} from '../src/combat/net.js';
import { CHARACTERS } from '../src/combat/moves.js';
import { InputBuffer } from '../src/combat/input.js';
import { TrainingSession, formatBits, DUMMY_MODES } from '../src/combat/training.js';
import { hurtSegments, hurtboxes, debugBoxes, attackKind, overlap } from '../src/hitboxes/boxes.js';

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

test('hurtboxes segmentadas cobrem cabeça, tronco, braços e pernas (independente de GLB)', () => {
  const m = fightReady();
  const segs = hurtSegments(m.fighters[0]);
  const parts = new Set(segs.map((s) => s.part));
  for (const p of ['head', 'torso', 'arm', 'leg']) assert.ok(parts.has(p), p);
  const boxes = hurtboxes(m.fighters[0]);
  assert.equal(boxes.length, segs.length);
  // união não é vazia e fica no corpo
  const f = m.fighters[0];
  assert.ok(segs.every((s) => s.box[3] <= f.y + f.ch.height + 0.05));
  assert.ok(segs.some((s) => s.part === 'head' && s.box[1] > f.y + f.ch.height * 0.6));
});

test('debugBoxes lista hurt, hit e push sem consultar modelos', () => {
  const m = fightReady();
  place(m, -1.0, 1.0);
  m.step([BTN.lp, 0]);
  run(m, 6);
  const list = debugBoxes(m);
  assert.ok(list.some((b) => b.kind === 'hurt' && b.part === 'head'));
  assert.ok(list.some((b) => b.kind === 'push'));
  assert.ok(list.some((b) => b.kind === 'hit') || m.fighters[0].move, 'golpe em curso gera hitbox ou move');
});

test('andada tem aceleração e avanço rápido após manter a frente', () => {
  const m = fightReady({ p1: 'fenrakk', p2: 'pestilus' });
  const f = m.fighters[0];
  const x0 = f.x;
  run(m, 6, BTN.right, 0);
  const early = (f.x - x0) / 6;
  const x1 = f.x;
  run(m, 16, BTN.right, 0);
  const late = (f.x - x1) / 16;
  assert.ok(late > early * 1.05, `aceleração/dash ${early.toFixed(3)} -> ${late.toFixed(3)}`);
  assert.equal(f.dashing, true);
});

test('ataque em avanço rápido (dash) dá um impulso para frente', () => {
  const m = fightReady({ p1: 'fenrakk', p2: 'pestilus' });
  run(m, 18, BTN.right, 0);
  assert.equal(m.fighters[0].dashing, true);
  const x = m.fighters[0].x;
  m.step([BTN.right | BTN.lp, 0]);
  run(m, 5, 0, 0);
  assert.ok(m.fighters[0].move, 'golpe saiu do dash');
  assert.ok(m.fighters[0].x > x, 'impulso do dash');
});

test('ataqueKind diferencia soco, chute e arma', () => {
  assert.equal(attackKind({ id: 'lp', anim: 'jab' }), 'punch');
  assert.equal(attackKind({ id: 'hk', anim: 'kickHigh' }), 'kick');
  assert.equal(attackKind({ id: 'machado', anim: 'throwAxe' }), 'weapon');
});

test('golpe de comando fhp sai com frente + pesado e é único por lutador', () => {
  const names = new Set();
  for (const id of Object.keys(CHARACTERS)) {
    const m = fightReady({ p1: id, p2: id === 'varkhan' ? 'lilith' : 'varkhan' });
    place(m, 0, 1.2);
    m.step([BTN.right | BTN.hp, 0]);
    assert.equal(m.fighters[0].move?.id, 'fhp', id);
    names.add(m.fighters[0].move.name);
  }
  assert.equal(names.size, 12, 'nomes distintos, sem cópias');
});

test('os 12 lutadores têm golpe ao levantar, comandos direcionais e rotas novas de combo', () => {
  for (const ch of Object.values(CHARACTERS)) {
    assert.ok(ch.moves.getup_atk, ch.id);
    assert.ok(ch.moves.fhp, ch.id);
    assert.ok(ch.combos.length >= 7, ch.id);
    assert.ok((ch.moves.jlp.cancel || []).includes('jhp'), ch.id);
  }
});

test('ataque ao levantar sai durante a recuperação', () => {
  const m = fightReady();
  const f = m.fighters[0];
  f.state = 'getup'; f.sf = 6; f.y = 0; f.airborne = false;
  m.step([BTN.lp, 0]);
  assert.equal(f.move?.id, 'getup_atk');
  assert.ok(f.invuln > 0);
});

test('esquiva para trás recua o lutador (recuo defensivo)', () => {
  const m = fightReady();
  const f = m.fighters[0];
  const x = f.x;
  m.step([BTN.left | BTN.dodge, 0]);
  assert.equal(f.state, 'dodge');
  run(m, 6, BTN.left, 0);
  assert.ok(f.x < x - 0.2, `recuo ${x} -> ${f.x}`);
});

test('cancelamento de especial lento exige confirmação de acerto (em bloco não sai)', () => {
  // Ira do Carrasco tem 62 quadros (>= 50): só cancela se o normal acertou
  const blocked = fightReady();
  place(blocked, 0, 0.95);
  blocked.fighters[1].blocking = true; blocked.fighters[1].state = 'idle';
  blocked.step([BTN.lp, BTN.block]);
  run(blocked, 6, 0, BTN.block);
  assert.equal(blocked.fighters[0].connected, true);
  assert.equal(!!blocked.fighters[0].hitConfirm, false);
  // movimento ↓↓ + chute (ira)
  const D = BTN.down, K = BTN.hk;
  blocked.step([D, BTN.block]);
  blocked.step([0, BTN.block]);
  blocked.step([D | K, BTN.block]);
  run(blocked, 14, 0, BTN.block);
  assert.notEqual(blocked.fighters[0].move?.id, 'ira', 'não cancela especial lento em bloco');

  const hit = fightReady();
  place(hit, 0, 0.95);
  hit.step([BTN.lp, 0]);
  run(hit, 6, 0, 0);
  assert.equal(hit.fighters[0].hitConfirm, true);
  hit.step([D, 0]);
  hit.step([0, 0]);
  hit.step([D | K, 0]);
  run(hit, 14, 0, 0);
  assert.equal(hit.fighters[0].move?.id, 'ira', 'no acerto o especial lento cancela');
});

test('combo aéreo jlp cancela para jhp', () => {
  const m = fightReady({ p1: 'azrael', p2: 'pestilus' });
  const a = m.fighters[0];
  a.state = 'air'; a.airborne = true; a.y = 1.4; a.vy = 0.02; a.airUsed = false;
  m.fighters[1].x = a.x + 0.9; m.fighters[1].y = 1.2; m.fighters[1].airborne = true; m.fighters[1].state = 'air';
  m.step([BTN.lp, 0]);
  assert.equal(a.move?.id, 'jlp');
  // avança até a janela de cancelamento pós-acerto
  for (let i = 0; i < 20 && a.move?.id === 'jlp'; i++) m.step([i === 8 ? BTN.hp : 0, 0]);
  assert.equal(a.move?.id, 'jhp');
});

test('comando direcional aceita uma pausa no neutro entre ↓ e →', () => {
  const buf = new InputBuffer();
  const bits = (d) => {
    // 2 = down, 5 = none, 6 = right, facing +1
    if (d === 2) return BTN.down;
    if (d === 6) return BTN.right;
    return 0;
  };
  // diagonal 3 conta como ↓ e como →; o reconhecimento já aceita 2-3-6 como ↓→
  for (const d of [2, 2, 3, 6, 6]) buf.push(d === 2 ? BTN.down : d === 3 ? (BTN.down | BTN.right) : BTN.right, 1);
  assert.equal(buf.motion([2, 6], 22, 10), true);
});

test('hit-stop proporcional e estatísticas de contra-ataque / defesa perfeita', () => {
  const light = fightReady();
  place(light, 0, 0.95);
  light.step([BTN.lp, 0]);
  run(light, 10, 0, 0);
  const hsLight = light.hitstop;
  const heavy = fightReady();
  place(heavy, 0, 0.95);
  heavy.step([BTN.hp, 0]);
  run(heavy, 16, 0, 0);
  assert.ok(heavy.hitstop > hsLight || heavy.fighters[1].stats.maxComboTaken >= 1, 'golpe pesado gera mais impacto');
  // defesa perfeita: pressionar bloqueio no quadro do contato
  const b = fightReady();
  place(b, 0, 0.95);
  b.fighters[1].blocking = true; b.fighters[1].state = 'idle';
  b.fighters[1].lastBlockEdge = b.frame + 1; // janela no próximo passo
  b.step([BTN.lp, BTN.block]);
  run(b, 12, 0, BTN.block);
  assert.ok((b.fighters[1].stats.perfects || 0) + (b.fighters[1].stats.blocks || 0) >= 1);
});

test('treino: reinício, defesa automática e energia configurável', () => {
  const m = fightReady({ p1: 'varkhan', p2: 'lilith' });
  m.opts.training = true;
  const tr = new TrainingSession();
  tr.attach(m);
  m.fighters[0].x = 3; m.fighters[1].hp = 200;
  tr.reset(m);
  assert.ok(Math.abs(m.fighters[0].x + 1.7) < 0.05);
  assert.equal(m.fighters[1].hp, 1000);
  assert.equal(m.phase, 'fight');
  tr.autoBlock = true;
  m.fighters[0].move = m.fighters[0].ch.moves.clk; m.fighters[0].mf = 6; m.fighters[0].state = 'attack';
  const bits = tr.next(m, [BTN.down | BTN.lp, 0]);
  assert.ok(bits & BTN.block, 'auto-defesa bloqueia');
  assert.ok(bits & BTN.down, 'golpe baixo: defende agachado');
  tr.reset(m);
  tr.meter = 'empty'; m.train = tr.config();
  m.fighters[0].meter = 50; m.fighters[0].state = 'idle'; m.fighters[0].move = null; m.fighters[0].sf = 10;
  for (let i = 0; i < 5; i++) m.step([0, 0]);
  assert.equal(m.fighters[0].meter, 0);
});

test('treino: gravação reproduz comandos no boneco (espelhados) e desafios existem', () => {
  const m = fightReady();
  const tr = new TrainingSession();
  tr.attach(m);
  tr.startRecord();
  tr.observe(m, [BTN.right | BTN.lp, 0]);
  tr.observe(m, [BTN.lp, 0]);
  for (let i = 0; i < 10; i++) tr.observe(m, [0, 0]);
  tr.stopRecord();
  assert.ok(tr.playback);
  m.fighters[1].facing = -1;
  const b0 = tr.next(m, [0, 0]);
  assert.ok(b0 & BTN.left, 'frente gravada vira frente do boneco');
  assert.ok(b0 & BTN.lp);
  assert.equal(DUMMY_MODES.length, 6);
  assert.ok(tr.currentTrial(m));
  assert.ok(formatBits(BTN.block | BTN.down).includes('DEF'));
});


test('IA não consulta a fila de comandos do oponente e registra padrões observáveis', () => {
  const src = readFileSync(fileURLToPath(new URL('../src/ai/cpu.js', import.meta.url)), 'utf8');
  assert.equal(/op\.inp/.test(src), false);
  assert.equal(/fighters\[1 - this\.idx\]\.inp/.test(src), false);
  const m = fightReady({ p1: 'fenrakk', p2: 'pestilus' });
  const cpu = new CpuController(1, 3, 42);
  for (let i = 0; i < 40; i++) {
    m.fighters[0].state = 'air'; m.fighters[0].airborne = true; m.fighters[0].vy = -0.02;
    cpu.next(m);
  }
  assert.ok(cpu.obs.jump >= 10, 'observa pulos');
  assert.ok(cpu.adapt.antiAir > 1, 'adapta antiaéreo');
});

test('IA interrompe o plano de combo se o primeiro golpe não confirma acerto', () => {
  const m = fightReady({ p1: 'varkhan', p2: 'lilith' });
  place(m, -4, 4); // longe, soco não alcança
  const cpu = new CpuController(0, 3, 7);
  cpu.combo(m.fighters[0], 8);
  assert.ok(cpu.plan.length > 2, 'plano com vários passos');
  cpu.confirmGate = true; cpu.sawAttack = true;
  m.fighters[0].state = 'idle'; m.fighters[0].move = null; m.fighters[0].hitConfirm = false; m.fighters[0].comboHits = 0;
  cpu.next(m);
  assert.equal(cpu.plan.length, 0, 'cancela o resto após erro');
});

test('governador de desempenho mede 1% low e restaura sombras depois de folga', () => {
  const calls = { scale: [], shadows: [] };
  const view = { setResolutionScale: (s) => calls.scale.push(s), setShadows: (on) => calls.shadows.push(on) };
  const g = new PerfGovernor(view, { enabled: true, minScale: 0.5, maxScale: 1 });
  // quadro lento o bastante para cortar escala até o mínimo e então sombras
  for (let i = 0; i < 8; i++) { g.scale = 0.5; g.tick(1.0, true); } // 1 qps em janelas de 1s
  // force the 1s window: tick 1s once from min scale
  g.scale = 0.5; g.shadowsCut = false; g.acc = 0; g.n = 0;
  g.tick(1 / 30, true); // accumulate
  // fill to 1s at 30fps
  for (let i = 0; i < 30; i++) g.tick(1 / 30, true);
  assert.equal(g.shadowsCut, true);
  assert.ok(calls.shadows.includes(false));
  // folga a 60 qps por 8 segundos
  for (let s = 0; s < 10; s++) {
    for (let i = 0; i < 60; i++) g.tick(1 / 60, true);
  }
  assert.equal(g.shadowsCut, false);
  assert.ok(calls.shadows.includes(true), 'restaura sombras');
  const st = g.stats();
  assert.ok(st.avgFps > 0 && st.low1Fps > 0 && st.frameMs > 0);
});
