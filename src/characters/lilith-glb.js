// Lilith: modelo GLB do autor, dirigido pelo animador procedural do jogo (retarget nas ossadas).
// Sem clips baked. Se o carregamento falhar, buildFighter cai no placeholder.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { clone as cloneSkeleton } from '../../vendor/SkeletonUtils.js';
import { STANCE } from '../animation/poses.js';
import { glowSprite } from '../render/textures.js';

export const LILITH_GLB_URL = new URL('../../assets/models/lilith.glb', import.meta.url).href;
export const LILITH_MODEL_HEIGHT = 1.7;
export const LILITH_GAME_HEIGHT = 1.8;

// Mapeamento conferido pelas posições de bind (Y-up, personagem olhando +Z, braços em T no ±X).
export const LILITH_BONES = {
  pelvis: 'Bone_000',
  spine: 'Bone_006',
  chest: 'Bone_005',
  upperChest: 'Bone_004',
  neck: 'Bone_026',
  head: 'Bone_025',
  clavA: 'Bone_040',
  shA: 'Bone_039',
  elA: 'Bone_038',
  handA: 'Bone_036',
  clavB: 'Bone_035',
  shB: 'Bone_034',
  elB: 'Bone_033',
  handB: 'Bone_031',
  hipA: 'Bone_016',
  knA: 'Bone_015',
  ankleA: 'Bone_014',
  hipB: 'Bone_021',
  knB: 'Bone_020',
  ankleB: 'Bone_019',
};

export const LILITH_DRESS = ['Bone_011', 'Bone_010', 'Bone_009', 'Bone_008', 'Bone_007'];
export const LILITH_HAIR = ['Bone_024', 'Bone_023', 'Bone_022'];

const DIMS = { hip: 0.96, thigh: 0.435, shin: 0.424, foot: 0.06, torso: 0.55, shoulder: 0.25, uarm: 0.3, farm: 0.28, armR: 0.065, legR: 0.085, hipW: 0.11 };

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _axis = new THREE.Vector3();

let _promise = null;
let _gltf = null;
let _error = null;

export function getCachedLilith() { return _gltf; }
export function lilithLoadError() { return _error; }

export function preloadLilith(url = LILITH_GLB_URL) {
  if (_gltf) return Promise.resolve(_gltf);
  if (_promise) return _promise;
  _promise = new Promise((resolve) => {
    const loader = new GLTFLoader();
    const done = (g, err) => {
      if (g) { _gltf = g; _error = null; }
      else { _gltf = null; _error = err || new Error('falha ao carregar Lilith'); console.warn('[sanguinarium] Lilith GLB:', _error); }
      resolve(_gltf);
    };
    const t = setTimeout(() => done(null, new Error('timeout ao carregar Lilith GLB')), 20000);
    loader.load(url, (g) => { clearTimeout(t); done(g, null); }, undefined, (err) => { clearTimeout(t); done(null, err); });
  });
  return _promise;
}

/** Direção de um membro do rig do jogo (bind ao longo de -Y) após rotation.set(rx, 0, rz). */
export function dirFromHang(rx, rz, out = new THREE.Vector3()) {
  out.set(0, -1, 0);
  _e.set(rx, 0, rz, 'XYZ');
  return out.applyEuler(_e);
}

function findBone(root, name) {
  let found = null;
  root.traverse((o) => { if (!found && o.name === name) found = o; });
  return found;
}

function bindBone(bone) {
  if (!bone) return null;
  const rest = {
    bone,
    quat: bone.quaternion.clone(),
    pos: bone.position.clone(),
    parent: bone.parent,
    axis: new THREE.Vector3(0, 1, 0).applyQuaternion(bone.quaternion).normalize(),
    downLocal: new THREE.Vector3(0, -1, 0),
  };
  if (bone.parent) {
    bone.parent.updateWorldMatrix(true, false);
    const pq = new THREE.Quaternion();
    bone.parent.getWorldQuaternion(pq).invert();
    const downParent = new THREE.Vector3(0, -1, 0).applyQuaternion(pq);
    rest.downLocal.copy(downParent).applyQuaternion(rest.quat.clone().invert()).normalize();
  }
  bone.userData.restQuat = rest.quat;
  bone.userData.homeParent = bone.parent;
  return rest;
}

function aimBone(rest, targetDir) {
  // versão bind (sem pai já rotacionado) — usada só se space for null
  if (!rest || !rest.bone) return;
  const bone = rest.bone;
  if (bone.parent !== rest.parent) return;
  _v.copy(targetDir);
  if (_v.lengthSq() < 1e-8) return;
  _v.normalize();
  _q.setFromUnitVectors(rest.axis, _v);
  bone.quaternion.copy(rest.quat).premultiply(_q);
}

const _parentQ = new THREE.Quaternion();
const _tmpP = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _q3 = new THREE.Quaternion();

/** Aponta o eixo +Y do osso para targetDir, em espaço do avatar (já com os pais atualizados). */
function aimInSpace(rest, targetDir, space) {
  if (!rest || !rest.bone) return;
  const bone = rest.bone;
  if (bone.parent !== rest.parent) return;
  if (!space) return aimBone(rest, targetDir);
  bone.parent.updateWorldMatrix(true, false);
  space.updateWorldMatrix(true, false);
  _v.copy(targetDir).transformDirection(space.matrixWorld);
  if (_v.lengthSq() < 1e-8) return;
  _v.normalize();
  bone.parent.getWorldQuaternion(_parentQ).invert();
  _v.applyQuaternion(_parentQ).normalize();
  _q.setFromUnitVectors(_v2.set(0, 1, 0), _v);
  bone.quaternion.copy(_q);
  // preserva a palma/lado de baixo do bind: gira em torno do osso para o vetor
  // que apontava para -Y no T-pose continuar o mais próximo possível de -Y
  if (rest.downLocal && rest.downLocal.lengthSq() > 1e-8) {
    _v3.set(0, -1, 0).transformDirection(space.matrixWorld);
    bone.parent.getWorldQuaternion(_parentQ).invert();
    _v3.applyQuaternion(_parentQ);
    _v3.addScaledVector(_v, -_v3.dot(_v));
    _v4.copy(rest.downLocal).applyQuaternion(bone.quaternion);
    _v4.addScaledVector(_v, -_v4.dot(_v));
    if (_v3.lengthSq() > 1e-8 && _v4.lengthSq() > 1e-8) {
      _q3.setFromUnitVectors(_v4.normalize(), _v3.normalize());
      bone.quaternion.premultiply(_q3);
    }
  }
}

function deltaEuler(rest, x, y, z) {
  if (!rest || !rest.bone || rest.bone.parent !== rest.parent) return;
  _e.set(x, y, z, 'XYZ');
  _q.setFromEuler(_e);
  rest.bone.quaternion.copy(rest.quat).multiply(_q);
}

export function buildLilithGlb(gltf, alt = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const stand = new THREE.Group();
  body.add(stand);

  const avatar = cloneSkeleton(gltf.scene);
  const scale = LILITH_GAME_HEIGHT / LILITH_MODEL_HEIGHT;
  avatar.scale.setScalar(scale);
  stand.add(avatar);

  const bones = {};
  const rest = {};
  for (const [k, name] of Object.entries(LILITH_BONES)) {
    const b = findBone(avatar, name);
    bones[k] = b;
    rest[k] = bindBone(b);
  }
  const dress = LILITH_DRESS.map((n) => bindBone(findBone(avatar, n))).filter(Boolean);
  const hair = LILITH_HAIR.map((n) => bindBone(findBone(avatar, n))).filter(Boolean);

  const skinMats = [];
  const furyMats = [];
  avatar.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      m.userData.baseEmissive = m.emissive ? m.emissive.getHex() : 0;
      m.userData.baseEI = m.emissiveIntensity ?? 0;
      if (m.color) {
        m.userData.baseColor = m.color.clone();
        skinMats.push(m);
      }
      if (m.emissive) furyMats.push(m);
      if (alt && m.color) m.color.offsetHSL(0.02, 0.04, 0.02);
    }
  });

  const rig = {
    root, body, stand, avatar, dims: { ...DIMS }, glb: true, rest, dress, hair, modelScale: scale,
    pelvis: bones.pelvis || stand,
    spine: bones.spine || stand,
    chest: bones.chest || bones.upperChest || stand,
    neck: bones.neck || stand,
    head: bones.head || stand,
    shA: bones.shA, elA: bones.elA, handA: bones.handA,
    shB: bones.shB, elB: bones.elB, handB: bones.handB,
    hipA: bones.hipA, knA: bones.knA, ankleA: bones.ankleA,
    hipB: bones.hipB, knB: bones.knB, ankleB: bones.ankleB,
  };

  // ponta de efeito na mão de ataque (A = +X)
  if (rig.handA) {
    rig.weaponTip = new THREE.Object3D();
    rig.weaponTip.position.set(0, 0.1, 0);
    rig.handA.add(rig.weaponTip);
  } else {
    rig.weaponTip = new THREE.Object3D();
    body.add(rig.weaponTip);
  }
  rig.weapon = rig.handA || body;

  // orbes carmesins e brilho nas mãos (VFX do jogo, presos aos ossos novos)
  const magic = new THREE.MeshStandardMaterial({ color: 0x200005, emissive: 0xff1838, emissiveIntensity: 1.6, roughness: 0.4 });
  magic.userData.shared = true;
  const orbs = new THREE.Group();
  (rig.pelvis || stand).add(orbs);
  orbs.position.set(0, 0.05, 0);
  const orbGlow = new THREE.SpriteMaterial({ map: glowSprite('#ff1030'), blending: THREE.AdditiveBlending, depthWrite: false });
  orbGlow.userData.shared = true;
  for (let i = 0; i < 3; i++) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), magic);
    const g = new THREE.Sprite(orbGlow);
    g.scale.set(0.25, 0.25, 1);
    o.add(g);
    o.userData.ph = (i / 3) * Math.PI * 2;
    orbs.add(o);
  }
  rig.orbs = orbs;

  const handGlowMat = new THREE.SpriteMaterial({ map: glowSprite('#ff1838'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 });
  handGlowMat.userData.shared = true;
  for (const h of [rig.handA, rig.handB]) {
    if (!h) continue;
    const g = new THREE.Sprite(handGlowMat);
    g.scale.set(0.28, 0.28, 1);
    g.position.set(0, 0.06, 0);
    h.add(g);
  }

  const flames = new THREE.Group();
  (rig.chest || stand).add(flames);
  flames.position.set(0, 0.08, 0.05);
  flames.visible = false;
  const flameMat = new THREE.SpriteMaterial({ map: glowSprite('#ff0820'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.7 });
  flameMat.userData.shared = true;
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Sprite(flameMat);
    f.position.set((i - 1.5) * 0.08, 0, 0);
    flames.add(f);
  }
  rig.flames = flames;

  // ferimentos: decalques simples nos ossos (o mesh único não tem malhas de ferida)
  const blood = new THREE.MeshStandardMaterial({ color: 0x5a0000, roughness: 0.35, emissive: 0x200000, emissiveIntensity: 0.6 });
  blood.userData.shared = true;
  const bruise = new THREE.MeshStandardMaterial({ color: 0x3a1838, roughness: 0.9, transparent: true, opacity: 0.7 });
  bruise.userData.shared = true;
  const dmg = { 1: [], 2: [], 3: [] };
  const addWound = (tier, parent, geo, mat, pos, rot, scl) => {
    if (!parent) return;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    if (scl) m.scale.set(...scl);
    m.visible = false;
    parent.add(m);
    dmg[tier].push(m);
  };
  addWound(1, rig.chest, new THREE.BoxGeometry(0.12, 0.03, 0.02), blood, [0.04, 0.02, 0.12], [0, 0, 0.5]);
  addWound(1, rig.head, new THREE.BoxGeometry(0.02, 0.08, 0.02), blood, [0.05, 0.02, 0.1]);
  addWound(2, rig.chest, new THREE.SphereGeometry(0.07, 8, 6), bruise, [-0.08, -0.02, 0.12], null, [1, 1, 0.3]);
  addWound(2, rig.shA, new THREE.BoxGeometry(0.03, 0.16, 0.03), blood, [0, 0.12, 0.04]);
  addWound(3, rig.chest, new THREE.SphereGeometry(0.1, 10, 8), blood, [0.02, 0.0, 0.13], null, [1, 1.3, 0.3]);
  addWound(3, rig.head, new THREE.SphereGeometry(0.07, 8, 6), blood, [-0.03, 0.0, 0.09], null, [1, 1.4, 0.4]);

  const fighter = {
    charId: 'lilith', root, rig, mats: { furyEmissive: furyMats, furyColor: 0xff0820, blood, skin: skinMats[0] }, dims: DIMS, tier: 0, furyOn: false, glb: true,
    setDamageTier(t) {
      if (t === this.tier) return;
      this.tier = t;
      for (const k of [1, 2, 3]) for (const m of dmg[k]) m.visible = t >= k;
      skinMats.forEach((m) => {
        if (!m.userData.baseColor) return;
        m.color.copy(m.userData.baseColor).lerp(new THREE.Color(0x5a0a08), t * 0.12);
      });
    },
    setFury(on, time = 0) {
      // Fúria segura: cor fixa e intensidade baixa (sem lerp acumulado), para a textura não sumir.
      this.furyOn = on;
      const pulse = on ? 0.18 + Math.sin(time * 8) * 0.06 : 0;
      for (const m of furyMats) {
        if (on) {
          m.emissive.setHex(0x3a0508);
          m.emissiveIntensity = (m.userData.baseEI ?? 0) + pulse;
        } else {
          if (m.userData.baseEmissive != null) m.emissive.setHex(m.userData.baseEmissive);
          m.emissiveIntensity = m.userData.baseEI ?? 0;
        }
      }
    },
    update(dt, time, info = {}) {
      dt = Math.min(dt, 0.05);
      const fwd = info.fwdSpeed || 0;
      if (rig.orbs) {
        const sp = this.furyOn ? 4.5 : 1.6, r = this.furyOn ? 0.55 : 0.42;
        rig.orbs.children.forEach((o) => {
          const a = time * sp + o.userData.ph;
          o.position.set(Math.cos(a) * r, Math.sin(a * 2) * 0.12, Math.sin(a) * r * 0.8);
        });
      }
      if (rig.flames) {
        rig.flames.visible = this.furyOn;
        if (this.furyOn) {
          rig.flames.children.forEach((f, i) => {
            const k = 0.8 + Math.sin(time * 23 + i * 1.7) * 0.25;
            f.scale.set(0.32 * k, 0.55 * k, 1);
            f.position.x = (i - 1.5) * 0.08 + Math.sin(time * 17 + i) * 0.03;
          });
        }
      }
      // tecido e cabelo: balanço mais visível em cima da pose de bind (não compete com o animador do corpo)
      dress.forEach((b, i) => {
        if (!b || b.bone.parent !== b.parent) return;
        const a = Math.sin(time * 2.1 + i * 0.7) * 0.14 + fwd * 0.18;
        const z = Math.cos(time * 1.7 + i * 0.9) * 0.07;
        b.bone.quaternion.copy(b.quat)
          .multiply(_q2.setFromAxisAngle(_axis.set(1, 0, 0), a))
          .multiply(_q.setFromAxisAngle(_axis.set(0, 0, 1), z));
      });
      hair.forEach((b, i) => {
        if (!b || b.bone.parent !== b.parent) return;
        const a = Math.sin(time * 2.6 + i) * 0.16 + fwd * 0.12;
        const z = Math.sin(time * 2.0 + i * 1.1) * 0.08;
        b.bone.quaternion.copy(b.quat)
          .multiply(_q2.setFromAxisAngle(_axis.set(1, 0, 0), a))
          .multiply(_q.setFromAxisAngle(_axis.set(0, 0, 1), z));
      });
    },
    dispose() {
      root.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach((mm) => { if (mm && !mm.userData.shared && !mm.map) mm.dispose(); });
        }
      });
    },
  };
  return fighter;
}

const PLANT_GAP = 0.34;
function legIK(L1, L2, z, h) {
  let D = Math.hypot(z, h);
  const maxD = L1 + L2 - 1e-4, minD = Math.abs(L1 - L2) + 1e-3;
  if (D > maxD) { const k = maxD / D; z *= k; h *= k; D = maxD; }
  if (D < minD) D = minD;
  const phi = Math.atan2(z, h);
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))));
  const kneeIn = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2))));
  return { lx: -(phi + a), k: Math.PI - kneeIn };
}

export function applyGlbPose(fm, p, extra = {}) {
  const r = fm.rig, d = r.dims, rest = r.rest;
  if (!rest) return;
  const legReach = (lx, k) => d.thigh * Math.cos(lx) + d.shin * Math.cos(lx + k);
  const legFwd = (lx, k) => -(d.thigh * Math.sin(lx) + d.shin * Math.sin(lx + k));
  let lAx = p.lAx, kA = p.kA, lBx = p.lBx, kB = p.kB;
  const hA = legReach(lAx, kA), hB = legReach(lBx, kB);
  const ground = Math.max(hA, hB) + d.foot;
  const lift = extra.lift || 0, lie = extra.lie || 0;
  const plantW = (!extra.air && lift < 0.05 && lie < 0.3)
    ? (extra.plantAmount != null ? extra.plantAmount : (extra.plant === false ? 0 : 1))
    : 0;
  const H = ground - d.foot + p.py;
  let plantA = 0, plantB = 0;
  if (plantW > 0.001) {
    if (H - hA < PLANT_GAP) { const s = legIK(d.thigh, d.shin, legFwd(lAx, kA), H); lAx += (s.lx - lAx) * plantW; kA += (s.k - kA) * plantW; plantA = plantW; }
    if (H - hB < PLANT_GAP) { const s = legIK(d.thigh, d.shin, legFwd(lBx, kB), H); lBx += (s.lx - lBx) * plantW; kB += (s.k - kB) * plantW; plantB = plantW; }
  }

  // o mesh já tem os pés no chão no bind: só sobe com py/lift (sem somar o comprimento da perna)
  if (r.stand) r.stand.position.y = p.py + lift;

  const flip = extra.flip || 0;
  r.body.rotation.set(-lie * Math.PI / 2 - flip, extra.spin || 0, extra.tilt || 0);
  const c = d.hip;
  r.body.position.set(0, lie * 0.16 + (flip ? c - c * Math.cos(flip) : 0), lie * (d.hip * 0.9) + (flip ? c * Math.sin(flip) : 0));

  // tronco / pescoço: Euler do jogo como rotação extra sobre o bind
  deltaEuler(rest.spine, p.spx * 0.7, p.spy * 0.5, p.spz * 0.7);
  deltaEuler(rest.chest, p.spx * 0.45, p.spy * 0.5, p.spz * 0.45);
  if (rest.upperChest) deltaEuler(rest.upperChest, p.spx * 0.15, 0, p.spz * 0.15);
  deltaEuler(rest.neck, p.nx, 0, 0);
  deltaEuler(rest.head, p.nx * 0.25, 0, 0);

  const space = r.stand || r.avatar || r.body;
  const dA = new THREE.Vector3(), dB = new THREE.Vector3();
  // clavículas acompanham um pouco o ombro, para o soco não ficar colado na guarda
  if (rest.clavA) deltaEuler(rest.clavA, p.aAx * 0.12, 0, p.aAz * 0.22);
  if (rest.clavB) deltaEuler(rest.clavB, p.aBx * 0.12, 0, p.aBz * 0.22);
  // braço/perna no jogo: rotação do cotovelo/joelho é local ao membro (bind em -Y).
  // a direção em espaço do personagem é o composto ombro+cotovelo / quadril+joelho.
  // cotovelo quase estendido (golpe) ganha um pouco mais de alcance para frente
  const extA = (Math.abs(p.eA) < 0.35) ? p.eA * 0.35 : p.eA;
  const extB = (Math.abs(p.eB) < 0.35) ? p.eB * 0.35 : p.eB;
  aimInSpace(rest.shA, dirFromHang(p.aAx, p.aAz, dA), space);
  aimInSpace(rest.shB, dirFromHang(p.aBx, p.aBz, dB), space);
  aimInSpace(rest.elA, dirFromHang(p.aAx + extA, p.aAz, dA), space);
  aimInSpace(rest.elB, dirFromHang(p.aBx + extB, p.aBz, dB), space);
  // palma para baixo e ombro mais firme quando o braço vai à frente (soco/golpe)
  const punchTwist = (sh, el, ext, ax) => {
    const amt = Math.max(0, 0.55 - Math.abs(ext)) * Math.max(0, -ax - 0.7);
    if (amt < 0.02 || !el || !el.bone) return;
    el.bone.quaternion.multiply(_q.setFromAxisAngle(_axis.set(0, 1, 0), amt * 0.85));
    if (sh && sh.bone) sh.bone.quaternion.multiply(_q.setFromAxisAngle(_axis.set(0, 1, 0), amt * 0.28));
  };
  punchTwist(rest.shA, rest.elA, extA, p.aAx);
  punchTwist(rest.shB, rest.elB, extB, p.aBx);
  aimInSpace(rest.hipA, dirFromHang(lAx, p.lAz, dA), space);
  aimInSpace(rest.hipB, dirFromHang(lBx, p.lBz, dB), space);
  aimInSpace(rest.knA, dirFromHang(lAx + kA, p.lAz, dA), space);
  aimInSpace(rest.knB, dirFromHang(lBx + kB, p.lBz, dB), space);

  const ankA = -(lAx + kA) * (0.35 + 0.65 * plantA);
  const ankB = -(lBx + kB) * (0.35 + 0.65 * plantB);
  deltaEuler(rest.ankleA, ankA, 0, 0);
  deltaEuler(rest.ankleB, ankB, 0, 0);
}
