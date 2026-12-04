// v0.8 — retarget do Pestilus (GLB do autor) e mapa de ossos
import test from 'node:test';
import assert from 'node:assert/strict';
import { STANCE } from '../src/animation/poses.js';
import { dirFromHang } from '../src/characters/lilith-glb.js';
import { PESTILUS_BONES, PESTILUS_GAME_HEIGHT, PESTILUS_MODEL_HEIGHT } from '../src/characters/pestilus-glb.js';
import { CHARACTERS } from '../src/combat/moves.js';

const RIG_KEYS = ['pelvis', 'spine', 'chest', 'neck', 'head', 'shA', 'elA', 'handA', 'shB', 'elB', 'handB', 'hipA', 'knA', 'ankleA', 'hipB', 'knB', 'ankleB'];

test('mapa de ossos do Pestilus cobre o rig do jogo e não colide com o da Lilith nos braços', async () => {
  const { LILITH_BONES } = await import('../src/characters/lilith-glb.js');
  for (const k of RIG_KEYS) {
    assert.ok(PESTILUS_BONES[k], k);
    assert.match(PESTILUS_BONES[k], /^Bone_\d+$/);
  }
  assert.ok(PESTILUS_GAME_HEIGHT / PESTILUS_MODEL_HEIGHT > 1 && PESTILUS_GAME_HEIGHT / PESTILUS_MODEL_HEIGHT < 1.2);
  // ombros do Pestilus não são as clavículas (Bone_023/028)
  assert.notEqual(PESTILUS_BONES.shA, PESTILUS_BONES.clavA);
  assert.notEqual(PESTILUS_BONES.shB, PESTILUS_BONES.clavB);
  // o mapa não é uma cópia do da Lilith (rigs diferentes)
  assert.notEqual(PESTILUS_BONES.shA, LILITH_BONES.shA);
  assert.notEqual(PESTILUS_BONES.hipA, LILITH_BONES.hipA);
});

test('Pestilus tem o conjunto completo de golpes para o retarget', () => {
  const ch = CHARACTERS.pestilus;
  assert.ok(ch.moves.bomba_toxica || ch.moves.bomba || Object.values(ch.moves).length >= 8);
  assert.ok(ch.superMove && ch.transform);
  assert.equal(ch.fatalities.length, 4);
  for (const m of Object.values(ch.moves)) {
    const anim = m.anim || 'jab';
    assert.ok(typeof anim === 'string' && anim.length);
  }
});

test('dirFromHang composto (Pestilus usa o mesmo animador): jab_s estende, stance guarda', async () => {
  const { POSES } = await import('../src/animation/poses.js');
  const punch = dirFromHang(POSES.jab_s.aAx + POSES.jab_s.eA, POSES.jab_s.aAz);
  const guard = dirFromHang(STANCE.aAx + STANCE.eA, STANCE.aAz);
  assert.ok(punch.z > guard.z);
  assert.ok(punch.z > 0.85);
});
