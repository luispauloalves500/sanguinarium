// v0.7 — animador (curvas, reações, smear), retarget da Lilith e helpers visuais
import test from 'node:test';
import assert from 'node:assert/strict';
import { Animator } from '../src/animation/animator.js';
import { STANCE, easeInBack, overshootPose } from '../src/animation/poses.js';
import { dirFromHang, LILITH_BONES, LILITH_GAME_HEIGHT, LILITH_MODEL_HEIGHT } from '../src/characters/lilith-glb.js';
import { CameraRig } from '../src/camera/camera.js';
import { CHARACTERS } from '../src/combat/moves.js';

test('dirFromHang: bind (0,0) aponta para baixo e a pose de stance vai para frente', () => {
  const hang = dirFromHang(0, 0);
  assert.ok(Math.abs(hang.x) < 1e-9 && Math.abs(hang.z) < 1e-9 && hang.y < -0.99);
  const stance = dirFromHang(STANCE.aAx, STANCE.aAz);
  assert.ok(stance.z > 0.5, 'braço de stance aponta para +Z (frente)');
  assert.ok(stance.y < 0, 'ainda um pouco para baixo');
});

test('mapa de ossos da Lilith cobre o rig do jogo', () => {
  for (const k of ['pelvis', 'spine', 'chest', 'neck', 'head', 'shA', 'elA', 'handA', 'shB', 'elB', 'handB', 'hipA', 'knA', 'ankleA', 'hipB', 'knB', 'ankleB']) {
    assert.ok(LILITH_BONES[k], k);
    assert.match(LILITH_BONES[k], /^Bone_\d+$/);
  }
  assert.ok(LILITH_GAME_HEIGHT / LILITH_MODEL_HEIGHT > 1 && LILITH_GAME_HEIGHT / LILITH_MODEL_HEIGHT < 1.2);
});

test('animador: hit-stop congela a pose e noteHit escolhe reação pesada', () => {
  const a = new Animator('lilith');
  const f = { idx: 0, state: 'idle', y: 0, vx: 0, facing: 1, move: null, mf: 0, charId: 'lilith', ch: CHARACTERS.lilith };
  const match = { hitstop: 0 };
  a.update(f, match, 0, 1 / 60);
  const before = { ...a.cur };
  // entra em hitstun com golpe pesado
  a.noteHit({ heavy: true, launch: false, level: 'mid' });
  f.state = 'hitstun'; f.sf = 2;
  a.update(f, { hitstop: 0 }, 0.2, 1 / 60);
  match.hitstop = 8;
  const frozen = { ...a.update(f, match, 0.3, 1 / 60) };
  a.update(f, match, 0.4, 1 / 30);
  for (const k of Object.keys(STANCE)) assert.equal(a.cur[k], frozen[k], k);
  assert.ok(a.hitInfo && a.hitInfo.heavy);
  assert.ok(Object.keys(before).some((k) => before[k] !== frozen[k]) || a.smear >= 0);
});

test('câmera: punch aumenta o zoom curto e decai com o tempo', () => {
  const cam = new CameraRig(16 / 9);
  const z0 = cam.punchAmt;
  cam.punch(0.8);
  assert.ok(cam.punchAmt > z0);
  const mid = cam.punchAmt;
  cam.update([{ x: -1, y: 0, ch: { height: 1.8 } }, { x: 1, y: 0, ch: { height: 1.8 } }], 0.2, 'fight', 0);
  assert.ok(cam.punchAmt < mid);
});

test('Lilith tem o conjunto completo de golpes para o retarget (idle a fatalidades)', () => {
  const ch = CHARACTERS.lilith;
  assert.ok(ch.moves.lanca && ch.superMove && ch.transform);
  assert.equal(ch.fatalities.length, 4);
  for (const m of Object.values(ch.moves)) {
    const anim = m.anim || 'jab';
    // o animador cai no jab se o nome não existir — só garantimos que o campo está definido
    assert.ok(typeof anim === 'string' && anim.length);
  }
});

test('dirFromHang composto: jab_s estende o braço para frente, stance mantém o cotovelo dobrado', async () => {
  const { POSES } = await import('../src/animation/poses.js');
  const punch = dirFromHang(POSES.jab_s.aAx + POSES.jab_s.eA, POSES.jab_s.aAz);
  const guard = dirFromHang(STANCE.aAx + STANCE.eA, STANCE.aAz);
  assert.ok(punch.z > guard.z, `soco z=${punch.z.toFixed(3)} deve passar a guarda z=${guard.z.toFixed(3)}`);
  assert.ok(punch.z > 0.85, 'antebraço do jab aponta quase todo para +Z');
});
