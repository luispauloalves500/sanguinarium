// v0.12 — pés no chão (idle e agachado) e sombra de contato
import './dom-stub.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFighter, applyPose } from '../src/characters/models.js';
import { POSES } from '../src/animation/poses.js';
import { applyStyle } from '../src/animation/styles.js';
import { CHARACTERS } from '../src/combat/moves.js';
import { captureBindSole, plantFeet, lowestSoleY, onGroundVisual, createContactShadow } from '../src/render/footplant.js';

const IDS = Object.keys(CHARACTERS);

function placeIdle(id, poseName = 'stance') {
  const fm = buildFighter(id);
  if (fm.soleOffset == null) captureBindSole(fm);
  const p = { ...POSES[poseName] };
  applyStyle(p, id, poseName === 'land' ? 'stance' : poseName);
  applyPose(fm, p, { plant: true, plantAmount: 1, lift: 0, air: false, lie: 0 });
  fm.root.position.set(0, 0, 0);
  fm.root.rotation.y = Math.PI / 2;
  plantFeet(fm, 0, true);
  fm.root.updateMatrixWorld(true);
  return fm;
}

test('o pé mais baixo de cada lutador toca o chão no idle (folga de 2 cm)', () => {
  const rows = {};
  for (const id of IDS) {
    const fm = placeIdle(id, 'stance');
    const y = lowestSoleY(fm);
    rows[id] = { soleY: y, soleOffset: fm.soleOffset, glb: !!fm.glb };
    assert.ok(y != null, id);
    assert.ok(y >= -0.01 && y <= 0.02, `${id} sola em ${y} (esperado ~0 a 0,02)`);
  }
  // deixa o relatório no runner para inspeção
  console.log('# pés idle', JSON.stringify(rows));
});

test('pés no chão também no agachado e na aterrissagem', () => {
  for (const id of IDS) {
    for (const pose of ['land']) {
      const fm = placeIdle(id, pose);
      const y = lowestSoleY(fm);
      assert.ok(y >= -0.015 && y <= 0.025, `${id} ${pose} sola ${y}`);
    }
    // crouch: POSES usam cjab_w que inclui CROUCH? use land which is CROUCH-based.
    // também testamos a pose base de land já acima.
  }
  // agachar: pega a pose cjab_w (crouch)
  for (const id of ['varkhan', 'lilith', 'kazuro', 'brakkor', 'seraphis', 'rx99']) {
    const fm = placeIdle(id, 'cjab_w');
    const y = lowestSoleY(fm);
    assert.ok(y >= -0.015 && y <= 0.03, `${id} crouch sola ${y}`);
  }
});

test('onGroundVisual é falso no ar e verdadeiro no idle', () => {
  assert.equal(onGroundVisual({ y: 0, state: 'idle' }, { air: false, lie: 0 }), true);
  assert.equal(onGroundVisual({ y: 0.5, state: 'air' }, { air: true, lie: 0 }), false);
  assert.equal(onGroundVisual({ y: 0, state: 'juggle' }, { air: true, lie: 0 }), false);
  assert.equal(onGroundVisual({ y: 0, state: 'idle', hidden: true }, { air: false }), false);
});

test('sombra de contato existe e não depende do shadow map', () => {
  const m = createContactShadow();
  assert.equal(m.name, 'contactShadow');
  assert.equal(m.castShadow, false);
  assert.ok(m.material.transparent);
  assert.equal(m.material.depthWrite, false);
  m.geometry.dispose();
});

import { ARENAS } from '../src/combat/moves.js';
import { ARENA_RULES, createStage } from '../src/combat/arena.js';
import { themeOf, THEMES } from '../src/render/backdrop.js';
import { GDD_ARENA_IDS } from '../src/render/arenas3.js';

test('v0.12 C: arenas do GDD têm regras, duas áreas e tema de fundo', () => {
  const added = ['manicomio', 'navio', 'laboratorio', 'cemiterio_congelado', 'tumba', 'floresta', 'castelo', 'trono'];
  assert.deepEqual(GDD_ARENA_IDS, added);
  for (const id of added) {
    assert.ok(ARENAS[id], id);
    const r = ARENA_RULES[id];
    assert.equal(r.areas.length, 2, id);
    const st = createStage(id, true);
    assert.equal(st.enabled, true);
    assert.equal(st.rules.interact, r.interact);
    assert.ok(THEMES[themeOf(id, 0)], 'tema 0 ' + id);
    assert.ok(THEMES[themeOf(id, 1)], 'tema 1 ' + id);
  }
});
