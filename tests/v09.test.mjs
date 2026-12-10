// v0.9 — estilos por lutador, blends do animador, buffer de entrada e arquétipos
import test from 'node:test';
import assert from 'node:assert/strict';
import { Animator } from '../src/animation/animator.js';
import { STYLES, styleIds, styleOf, applyStyle } from '../src/animation/styles.js';
import { POSES, STANCE, POSE_KEYS } from '../src/animation/poses.js';
import { CHARACTERS } from '../src/combat/moves.js';
import * as C from '../src/core/constants.js';
import { fightReady, run, BTN } from './helpers.mjs';

const IDS = Object.keys(CHARACTERS);

test('os 12 lutadores têm estilo próprio (postura, ritmo e arquétipo)', () => {
  assert.equal(styleIds().length, 12);
  for (const id of IDS) {
    const s = styleOf(id);
    assert.equal(s, STYLES[id], id);
    assert.ok(s.label && s.archetype && s.stance, id);
    assert.ok('walkRate' in s && 'breathe' in s && 'overshoot' in s, id);
  }
  // Magnus segue o GDD: especialista corporal, não mago à distância
  assert.equal(STYLES.magnus.archetype, 'striker');
  assert.match(STYLES.magnus.label, /boxe|corporal|guarda/i);
  assert.ok(CHARACTERS.magnus.ai.preferred < 1.6, 'Magnus luta perto');
  assert.ok(CHARACTERS.magnus.ai.zoning < 0.3, 'Magnus não é zoner');

  // posturas visualmente distintas: distância euclidiana dos offsets de stance
  const vec = (id) => POSE_KEYS.map((k) => STYLES[id].stance[k] || 0);
  const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  let min = Infinity, pair = '';
  for (let i = 0; i < IDS.length; i++) {
    for (let j = i + 1; j < IDS.length; j++) {
      const d = dist(vec(IDS[i]), vec(IDS[j]));
      if (d < min) { min = d; pair = `${IDS[i]}-${IDS[j]}`; }
    }
  }
  assert.ok(min >= 0.25, `posturas próximas demais: ${pair} d=${min.toFixed(3)}`);
});

test('estilos de jogabilidade: velocidade, pulo e IA distintos', () => {
  const ch = CHARACTERS;
  assert.ok(ch.kazuro.walkF > ch.brakkor.walkF + 0.015, 'Kazuro bem mais rápido que Brakkor');
  assert.ok(ch.fenrakk.walkF > ch.pestilus.walkF + 0.015, 'Fenrakk bem mais rápido que Pestilus');
  assert.ok(ch.rx99.jumpSquat > ch.kazuro.jumpSquat, 'RX-99 tem squat mais longo');
  assert.ok(ch.brakkor.jumpSquat >= 6 && ch.fenrakk.jumpSquat <= 3);
  assert.ok(ch.azrael.jumpVY > ch.brakkor.jumpVY + 0.03, 'Azrael salta mais alto que Brakkor');
  assert.ok(ch.lilith.ai.preferred > ch.magnus.ai.preferred + 1.2, 'Lilith zona, Magnus fecha');
  assert.ok(ch.fenrakk.ai.jumpIn > ch.rx99.ai.jumpIn, 'Fenrakk entra pulando mais que RX-99');
  assert.ok(ch.rx99.ai.feint < ch.nymera.ai.feint, 'RX-99 é mais rígido, Nymera finta');
});

test('animador: intro, jumpHang no ápice e jumpSquat na preparação', () => {
  const a = new Animator('kazuro');
  const f = { idx: 0, state: 'idle', y: 0, vx: 0, vy: 0, facing: 1, move: null, mf: 0, sf: 0, charId: 'kazuro', ch: CHARACTERS.kazuro, blocking: false };
  const intro = { ...a.target(f, { phase: 'intro', pf: 30 }, 0).pose };
  const idle = { ...a.target(f, { phase: 'fight', pf: 0 }, 0).pose };
  // intro de Kazuro abaixa menos ou levanta o braço B em relação ao stance de luta
  assert.ok(Math.abs(intro.aBx - idle.aBx) > 0.12 || Math.abs(intro.spy - idle.spy) > 0.05, 'intro visível');

  f.state = 'jumpsquat';
  const squat = { ...a.target(f, { phase: 'fight' }, 0).pose };
  assert.ok(squat.kA > idle.kA + 0.6, 'jumpSquat dobra o joelho');

  f.state = 'air'; f.vy = 0.01; f.y = 1;
  const hang = { ...a.target(f, { phase: 'fight' }, 0).pose };
  f.vy = 0.15;
  const up = { ...a.target(f, { phase: 'fight' }, 0).pose };
  f.vy = -0.12;
  const down = { ...a.target(f, { phase: 'fight' }, 0).pose };
  assert.ok(hang.kA !== up.kA || hang.aAx !== up.aAx, 'hang ≠ subida');
  assert.ok(down.spx !== hang.spx || down.kA !== hang.kA, 'queda ≠ hang');
});

test('animador: estilos não reaproveitam a mesma pose de guarda', () => {
  const poses = {};
  for (const id of IDS) {
    const a = new Animator(id);
    const f = { idx: 0, state: 'idle', y: 0, vx: 0, facing: 1, move: null, mf: 0, charId: id, ch: CHARACTERS[id], blocking: false };
    poses[id] = { ...a.target(f, { phase: 'fight' }, 0).pose };
  }
  const keys = ['spx', 'aAx', 'aBx', 'eA', 'eB', 'lAx', 'kA', 'py', 'nx', 'spy'];
  let min = Infinity, pair = '';
  for (let i = 0; i < IDS.length; i++) {
    for (let j = i + 1; j < IDS.length; j++) {
      const d = Math.hypot(...keys.map((k) => (poses[IDS[i]][k] || 0) - (poses[IDS[j]][k] || 0)));
      if (d < min) { min = d; pair = `${IDS[i]}-${IDS[j]}`; }
    }
  }
  assert.ok(min >= 0.28, `guarda parecida: ${pair} d=${min.toFixed(3)}`);
  // Fenrakk bem mais baixo que Seraphis/RX-99
  assert.ok(poses.fenrakk.spx > poses.rx99.spx + 0.25, 'Fenrakk mais curvado que RX-99');
  assert.ok((poses.seraphis.py + 0.05) >= poses.fenrakk.py, 'Seraphis não fica tão baixa quanto Fenrakk');
  assert.ok(poses.kazuro.spx > poses.azrael.spx, 'Kazuro mais baixo que Azrael');
  assert.ok(poses.magnus.eA < poses.brakkor.eA, 'Magnus guarda alta de boxe, Brakkor braços abertos');
});

test('animador: plantAmount suaviza a troca walk→idle (sem flip booleano imediato)', () => {
  const a = new Animator('varkhan');
  const f = { idx: 0, state: 'walk', y: 0, vx: 0.05, facing: 1, move: null, mf: 0, charId: 'varkhan', ch: CHARACTERS.varkhan, blocking: false };
  a.plantAmount = 1;
  a.update(f, { phase: 'fight', hitstop: 0 }, 0, 1 / 60);
  assert.ok(a.plantAmount < 1, 'plant começa a soltar no andar');
  const mid = a.plantAmount;
  a.update(f, { phase: 'fight', hitstop: 0 }, 0.1, 1 / 60);
  assert.ok(a.plantAmount <= mid + 1e-6);
  f.state = 'idle'; f.vx = 0;
  const before = a.plantAmount;
  a.update(f, { phase: 'fight', hitstop: 0 }, 0.2, 1 / 60);
  assert.ok(a.plantAmount > before, 'plant volta aos poucos');
  assert.ok(a.plantAmount < 0.99, 'ainda não instantâneo');
});

test('buffer de entrada v0.9: ataque após 5 quadros ainda sai (antes o padrão era 4)', () => {
  assert.equal(C.INPUT_BUFFER, 8);
  assert.equal(C.MOTION_WINDOW, 22);
  assert.equal(C.MOTION_LATENESS, 10);
  const m = fightReady();
  const f = m.fighters[0], o = m.fighters[1];
  // atordoado e inerte: o J é guardado e deve sair ao recuperar (5 quadros depois)
  f.state = 'hitstun'; f.hitstun = 6; f.sf = 0; f.move = null; f.connected = false;
  m.step([BTN.lp, 0]);
  run(m, 5, 0, 0);
  assert.equal(f.state, 'attack', 'lp no buffer de 6 quadros inicia o golpe ao sair do hitstun');
  assert.ok(f.move && f.move.id === 'lp');
});

test('Kazuro anda e salta mais rápido/alto que Brakkor na simulação', () => {
  const m = fightReady({ p1: 'kazuro', p2: 'brakkor' });
  const [k, b] = m.fighters;
  run(m, 20, BTN.right, BTN.right);
  assert.ok(k.x > -2, 'kazuro avançou');
  const kWalk = k.x;
  // reset positions
  k.x = -1.5; b.x = 1.5; k.vx = 0; b.vx = 0; k.state = 'idle'; b.state = 'idle';
  const k0 = k.x, b0 = b.x;
  run(m, 30, BTN.right, BTN.left);
  const kGain = k.x - k0, bGain = b0 - b.x;
  assert.ok(kGain > bGain + 0.15, `kazuro andou ${kGain.toFixed(3)} vs brakkor ${bGain.toFixed(3)}`);

  const m2 = fightReady({ p1: 'kazuro', p2: 'brakkor' });
  m2.step([BTN.up, BTN.up]);
  assert.equal(m2.fighters[0].state, 'jumpsquat');
  // kazuro squat 3, brakkor 6
  run(m2, 3, 0, 0);
  assert.equal(m2.fighters[0].state, 'air', 'Kazuro já no ar no 3º quadro após squat');
  assert.equal(m2.fighters[1].state, 'jumpsquat', 'Brakkor ainda no squat');
  const kv = m2.fighters[0].vy;
  run(m2, 3, 0, 0);
  assert.equal(m2.fighters[1].state, 'air');
  assert.ok(kv > m2.fighters[1].vy, 'Kazuro sai com jumpVY maior');
});

test('applyStyle soma offsets sem apagar a pose-base', () => {
  const out = { ...STANCE };
  applyStyle(out, 'fenrakk', 'stance');
  assert.ok(out.spx > STANCE.spx + 0.3);
  assert.equal(Object.keys(out).sort().join(), POSE_KEYS.slice().sort().join());
});
