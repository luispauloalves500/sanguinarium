// v0.10 — retarget da Nymera e do Varkhan (GLBs do autor) e mapas de ossos
import test from 'node:test';
import assert from 'node:assert/strict';
import { STANCE } from '../src/animation/poses.js';
import { dirFromHang } from '../src/characters/lilith-glb.js';
import { NYMERA_BONES, NYMERA_GAME_HEIGHT, NYMERA_MODEL_HEIGHT } from '../src/characters/nymera-glb.js';
import { VARKHAN_BONES, VARKHAN_GAME_HEIGHT, VARKHAN_MODEL_HEIGHT } from '../src/characters/varkhan-glb.js';
import { CHARACTERS } from '../src/combat/moves.js';

const RIG_KEYS = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shA', 'elA', 'handA', 'shB', 'elB', 'handB', 'hipA', 'knA', 'ankleA', 'hipB', 'knB', 'ankleB'];

test('mapa de ossos da Nymera cobre o rig e não colide com Lilith/Pestilus', async () => {
  const { LILITH_BONES } = await import('../src/characters/lilith-glb.js');
  const { PESTILUS_BONES } = await import('../src/characters/pestilus-glb.js');
  for (const k of RIG_KEYS) {
    assert.ok(NYMERA_BONES[k], k);
    assert.match(NYMERA_BONES[k], /^Bone_\d+$/);
  }
  assert.equal(NYMERA_GAME_HEIGHT, CHARACTERS.nymera.height);
  assert.ok(NYMERA_GAME_HEIGHT / NYMERA_MODEL_HEIGHT > 0.85 && NYMERA_GAME_HEIGHT / NYMERA_MODEL_HEIGHT < 1.05);
  assert.notEqual(NYMERA_BONES.shA, NYMERA_BONES.clavA);
  assert.notEqual(NYMERA_BONES.shB, NYMERA_BONES.clavB);
  assert.notEqual(NYMERA_BONES.shA, LILITH_BONES.shA);
  assert.notEqual(NYMERA_BONES.hipA, LILITH_BONES.hipA);
  assert.notEqual(NYMERA_BONES.shA, PESTILUS_BONES.shA);
  assert.notEqual(NYMERA_BONES.head, PESTILUS_BONES.head);
});

test('mapa de ossos do Varkhan cobre o rig, tem cabeça e não gira Bone_001 como tecido', async () => {
  const { LILITH_BONES } = await import('../src/characters/lilith-glb.js');
  const { NYMERA_BONES: NB } = await import('../src/characters/nymera-glb.js');
  for (const k of RIG_KEYS) {
    assert.ok(VARKHAN_BONES[k], k);
    assert.match(VARKHAN_BONES[k], /^Bone_\d+$/);
  }
  assert.equal(VARKHAN_GAME_HEIGHT, CHARACTERS.varkhan.height);
  assert.ok(VARKHAN_GAME_HEIGHT / VARKHAN_MODEL_HEIGHT > 1.05 && VARKHAN_GAME_HEIGHT / VARKHAN_MODEL_HEIGHT < 1.25);
  assert.notEqual(VARKHAN_BONES.shA, VARKHAN_BONES.clavA);
  assert.notEqual(VARKHAN_BONES.shB, VARKHAN_BONES.clavB);
  // cabeça própria (não é Dullahan) e Bone_001 não entra no mapa posável
  assert.equal(VARKHAN_BONES.head, 'Bone_015');
  const used = new Set(Object.values(VARKHAN_BONES));
  assert.equal(used.has('Bone_001'), false, 'Bone_001 é pai da coluna e das pernas');
  assert.notEqual(VARKHAN_BONES.shA, LILITH_BONES.shA);
  assert.notEqual(VARKHAN_BONES.hipA, NB.hipA);
  assert.notEqual(VARKHAN_BONES.head, NB.head);
});

test('Nymera e Varkhan têm o conjunto completo de golpes para o retarget', () => {
  for (const id of ['nymera', 'varkhan']) {
    const ch = CHARACTERS[id];
    assert.ok(Object.values(ch.moves).length >= 8, id);
    assert.ok(ch.superMove && ch.transform, id);
    assert.equal(ch.fatalities.length, 4, id);
    for (const m of Object.values(ch.moves)) {
      const anim = m.anim || 'jab';
      assert.ok(typeof anim === 'string' && anim.length, id + ':' + (m.id || anim));
    }
  }
  assert.ok(CHARACTERS.nymera.moves.lanca_gelo);
  assert.ok(CHARACTERS.varkhan.moves.machado || CHARACTERS.varkhan.moves.corrente);
});

test('dirFromHang continua válido: jab_s estende, stance guarda', async () => {
  const { POSES } = await import('../src/animation/poses.js');
  const punch = dirFromHang(POSES.jab_s.aAx + POSES.jab_s.eA, POSES.jab_s.aAz);
  const guard = dirFromHang(STANCE.aAx + STANCE.eA, STANCE.aAz);
  assert.ok(punch.z > guard.z);
  assert.ok(punch.z > 0.85);
});

test('v0.10: keyframes intermediários, recuperação, getup e passada existem', async () => {
  const { POSES } = await import('../src/animation/poses.js');
  for (const k of ['jab_m', 'jab_r', 'axeSwing_m', 'axeSwing_r', 'claw_m', 'kickMid_m', 'kickHigh_m', 'walkExtA', 'walkExtB', 'getupReach', 'getupRise', 'knockSit']) {
    assert.ok(POSES[k], k);
  }
  const { Animator } = await import('../src/animation/animator.js');
  const { GETUP_FRAMES } = await import('../src/core/constants.js');
  const a = new Animator('varkhan');
  const base = { idx: 0, state: 'getup', y: 0, vx: 0, facing: 1, move: null, mf: 0, charId: 'varkhan', ch: CHARACTERS.varkhan, blocking: false };
  const p0 = { ...a.target({ ...base, sf: 0 }, { phase: 'fight' }, 0).pose };
  const pMid = { ...a.target({ ...base, sf: Math.round(GETUP_FRAMES * 0.5) }, { phase: 'fight' }, 0).pose };
  const pEnd = { ...a.target({ ...base, sf: GETUP_FRAMES }, { phase: 'fight' }, 0).pose };
  assert.ok(Math.abs(pMid.spx - p0.spx) > 0.05 || Math.abs(pMid.kA - p0.kA) > 0.15, 'getup meio ≠ início');
  assert.ok(Math.abs(pMid.spx - pEnd.spx) > 0.05 || Math.abs(pMid.lAx - pEnd.lAx) > 0.1, 'getup meio ≠ fim');
});

test('v0.10: golpes passam por mid e recover sem quebrar o jab', async () => {
  const { Animator } = await import('../src/animation/animator.js');
  const { POSES } = await import('../src/animation/poses.js');
  const a = new Animator('nymera');
  const mv = CHARACTERS.nymera.moves.lp || Object.values(CHARACTERS.nymera.moves).find((m) => (m.anim || 'jab') === 'jab');
  assert.ok(mv, 'golpe de jab');
  const hits = mv.hits || [];
  const k0 = hits[0] ? hits[0].f0 : 6;
  const k1 = hits[0] ? hits[hits.length - 1].f1 : 10;
  const f = { idx: 0, state: 'attack', y: 0, vx: 0, facing: 1, move: mv, mf: 0, sf: 0, charId: 'nymera', ch: CHARACTERS.nymera, blocking: false };
  f.mf = Math.max(0, k0 - 1);
  const wind = { ...a.target(f, { phase: 'fight' }, 0).pose };
  f.mf = k0 + 1;
  const mid = { ...a.target(f, { phase: 'fight' }, 0).pose };
  f.mf = k1;
  const strike = { ...a.target(f, { phase: 'fight' }, 0).pose };
  assert.ok(Math.abs(mid.eA - wind.eA) > 0.05 || Math.abs(mid.aAx - wind.aAx) > 0.05, 'mid ≠ wind');
  assert.ok(POSES.jab_s.eA > -0.5);
});
