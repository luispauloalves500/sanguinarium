// Pestilus: modelo GLB do autor, dirigido pelo animador procedural do jogo (retarget nas ossadas).
// Sem clips baked. Se o carregamento falhar, buildFighter cai no placeholder.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { clone as cloneSkeleton } from '../../vendor/SkeletonUtils.js';
import { glowSprite } from '../render/textures.js';
import { applyGlbPose } from './lilith-glb.js';

export const PESTILUS_GLB_URL = new URL('../../assets/models/pestilus.glb', import.meta.url).href;
export const PESTILUS_MODEL_HEIGHT = 1.7;
export const PESTILUS_GAME_HEIGHT = 1.9;

// Mapeamento conferido pelas posições de bind (Y-up, personagem olhando +Z, braços em T no ±X).
// A = +X (direita), B = −X (esquerda). Clavículas ficam no bind; ombro = braço.
export const PESTILUS_BONES = {
  pelvis: 'Bone_000',
  spine: 'Bone_005',
  chest: 'Bone_004',
  upperChest: 'Bone_003',
  neck: 'Bone_018',
  head: 'Bone_017',
  beak: 'Bone_016',
  clavA: 'Bone_023',
  shA: 'Bone_022',
  elA: 'Bone_021',
  handA: 'Bone_020',
  clavB: 'Bone_028',
  shB: 'Bone_027',
  elB: 'Bone_026',
  handB: 'Bone_025',
  hipA: 'Bone_010',
  knA: 'Bone_009',
  ankleA: 'Bone_008',
  hipB: 'Bone_015',
  knB: 'Bone_014',
  ankleB: 'Bone_013',
};

const DIMS = { hip: 0.94, thigh: 0.379, shin: 0.372, foot: 0.06, torso: 0.55, shoulder: 0.25, uarm: 0.14, farm: 0.16, armR: 0.07, legR: 0.09, hipW: 0.13 };

const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _axis = new THREE.Vector3();

let _promise = null;
let _gltf = null;
let _error = null;

export function getCachedPestilus() { return _gltf; }
export function pestilusLoadError() { return _error; }

export function preloadPestilus(url = PESTILUS_GLB_URL) {
  if (_gltf) return Promise.resolve(_gltf);
  if (_promise) return _promise;
  _promise = new Promise((resolve) => {
    const loader = new GLTFLoader();
    const done = (g, err) => {
      if (g) { _gltf = g; _error = null; }
      else { _gltf = null; _error = err || new Error('falha ao carregar Pestilus'); console.warn('[sanguinarium] Pestilus GLB:', _error); }
      resolve(_gltf);
    };
    const t = setTimeout(() => done(null, new Error('timeout ao carregar Pestilus GLB')), 20000);
    loader.load(url, (g) => { clearTimeout(t); done(g, null); }, undefined, (err) => { clearTimeout(t); done(null, err); });
  });
  return _promise;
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

export { applyGlbPose };

export function buildPestilusGlb(gltf, alt = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const stand = new THREE.Group();
  body.add(stand);

  const avatar = cloneSkeleton(gltf.scene);
  const scale = PESTILUS_GAME_HEIGHT / PESTILUS_MODEL_HEIGHT;
  avatar.scale.setScalar(scale);
  stand.add(avatar);

  const bones = {};
  const rest = {};
  for (const [k, name] of Object.entries(PESTILUS_BONES)) {
    const b = findBone(avatar, name);
    bones[k] = b;
    rest[k] = bindBone(b);
  }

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
      if (alt && m.color) m.color.offsetHSL(-0.04, 0.05, -0.03);
    }
  });

  const rig = {
    root, body, stand, avatar, dims: { ...DIMS }, glb: true, rest, dress: [], hair: [], modelScale: scale,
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

  if (rig.handA) {
    rig.weaponTip = new THREE.Object3D();
    rig.weaponTip.position.set(0, 0.12, 0);
    rig.handA.add(rig.weaponTip);
  } else {
    rig.weaponTip = new THREE.Object3D();
    body.add(rig.weaponTip);
  }
  rig.weapon = rig.handA || body;

  // moscas orbitando (VFX do jogo, presas ao peito)
  const flyMat = new THREE.MeshStandardMaterial({ color: 0x0a0a08, roughness: 0.6, emissive: 0x102000, emissiveIntensity: 0.4 });
  flyMat.userData.shared = true;
  const orbs = new THREE.Group();
  (rig.chest || stand).add(orbs);
  orbs.position.set(0, 0.08, 0);
  const orbGlow = new THREE.SpriteMaterial({ map: glowSprite('#70ff30'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.5 });
  orbGlow.userData.shared = true;
  for (let i = 0; i < 3; i++) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), flyMat);
    const g = new THREE.Sprite(orbGlow);
    g.scale.set(0.12, 0.12, 1);
    o.add(g);
    o.userData.ph = (i / 3) * Math.PI * 2;
    orbs.add(o);
  }
  rig.orbs = orbs;

  const flames = new THREE.Group();
  (rig.chest || stand).add(flames);
  flames.position.set(0, 0.06, -0.04);
  flames.visible = false;
  const flameMat = new THREE.SpriteMaterial({ map: glowSprite('#60ff20'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 });
  flameMat.userData.shared = true;
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Sprite(flameMat);
    const a = (i / 6 - 0.5) * 2.6;
    f.position.set(Math.sin(a) * 0.28, Math.cos(a) * 0.08, -0.08);
    flames.add(f);
  }
  rig.flames = flames;

  const blood = new THREE.MeshStandardMaterial({ color: 0x3a2a00, roughness: 0.35, emissive: 0x102000, emissiveIntensity: 0.5 });
  blood.userData.shared = true;
  const bruise = new THREE.MeshStandardMaterial({ color: 0x2a3a18, roughness: 0.9, transparent: true, opacity: 0.7 });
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
  addWound(1, rig.chest, new THREE.BoxGeometry(0.14, 0.025, 0.02), blood, [0.05, 0.04, 0.14], [0, 0, 0.5]);
  addWound(1, rig.head, new THREE.BoxGeometry(0.02, 0.08, 0.02), blood, [0.05, 0.0, 0.12]);
  addWound(2, rig.chest, new THREE.SphereGeometry(0.07, 8, 6), bruise, [-0.08, -0.02, 0.13], null, [1, 1, 0.3]);
  addWound(2, rig.shB, new THREE.BoxGeometry(0.025, 0.16, 0.03), blood, [0, 0.1, 0.04]);
  addWound(3, rig.chest, new THREE.SphereGeometry(0.1, 10, 8), blood, [0.04, 0.0, 0.14], null, [1, 1.3, 0.3]);
  addWound(3, rig.hipB, new THREE.SphereGeometry(0.08, 8, 6), blood, [0, 0.05, 0.08], null, [1, 1.5, 0.4]);

  const fighter = {
    charId: 'pestilus', root, rig, mats: { furyEmissive: furyMats, furyColor: 0x60ff20, blood, skin: skinMats[0] }, dims: DIMS, tier: 0, furyOn: false, glb: true,
    setDamageTier(t) {
      if (t === this.tier) return;
      this.tier = t;
      for (const k of [1, 2, 3]) for (const m of dmg[k]) m.visible = t >= k;
      skinMats.forEach((m) => {
        if (!m.userData.baseColor) return;
        m.color.copy(m.userData.baseColor).lerp(new THREE.Color(0x2a3a10), t * 0.1);
      });
    },
    // Fúria segura: intensidade baixa e cor fixa (sem lerp acumulado), para a textura continuar visível.
    setFury(on, time = 0) {
      this.furyOn = on;
      const pulse = on ? 0.16 + Math.sin(time * 8) * 0.05 : 0;
      for (const m of furyMats) {
        if (on) {
          m.emissive.setHex(0x143010);
          m.emissiveIntensity = (m.userData.baseEI ?? 0) + pulse;
        } else {
          if (m.userData.baseEmissive != null) m.emissive.setHex(m.userData.baseEmissive);
          m.emissiveIntensity = m.userData.baseEI ?? 0;
        }
      }
    },
    update(dt, time, info = {}) {
      dt = Math.min(dt, 0.05);
      // balanço do sobretudo: rotação atrasada em spine/chest (já posados).
      // NÃO gira Bone_001 — ele é pai da coluna e das pernas.
      const fwd = info.fwdSpeed || 0;
      this._coatX = (this._coatX ?? 0) + (((Math.sin(time * 1.85) * 0.055 + fwd * 0.07) - (this._coatX ?? 0)) * Math.min(1, dt * 5.5));
      this._coatZ = (this._coatZ ?? 0) + (((Math.cos(time * 1.35) * 0.03) - (this._coatZ ?? 0)) * Math.min(1, dt * 4.5));
      const sway = (restBone, x, z) => {
        if (!restBone || !restBone.bone) return;
        restBone.bone.quaternion
          .multiply(_q2.setFromAxisAngle(_axis.set(1, 0, 0), x))
          .multiply(_q.setFromAxisAngle(_axis.set(0, 0, 1), z));
      };
      sway(rig.rest && rig.rest.spine, this._coatX * 0.55, this._coatZ * 0.4);
      sway(rig.rest && rig.rest.chest, this._coatX * 0.85, this._coatZ * 0.65);
      if (rig.orbs) {
        const sp = this.furyOn ? 5.2 : 2.2, r = this.furyOn ? 0.5 : 0.38;
        rig.orbs.children.forEach((o) => {
          const a = time * sp + o.userData.ph;
          o.position.set(Math.cos(a) * r, Math.sin(a * 2.4) * 0.14, Math.sin(a) * r * 0.75);
        });
      }
      if (rig.flames) {
        rig.flames.visible = this.furyOn;
        if (this.furyOn) {
          rig.flames.children.forEach((f, i) => {
            const k = 0.75 + Math.sin(time * 19 + i * 1.4) * 0.28;
            f.scale.set(0.28 * k, 0.48 * k, 1);
            const a = (i / 6 - 0.5) * 2.6;
            f.position.x = Math.sin(a) * 0.28 + Math.sin(time * 15 + i) * 0.03;
          });
        }
      }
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
