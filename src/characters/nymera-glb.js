// Nymera: modelo GLB do autor, dirigido pelo animador procedural do jogo (retarget nas ossadas).
// Sem clips baked. Se o carregamento falhar, buildFighter cai no placeholder.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { clone as cloneSkeleton } from '../../vendor/SkeletonUtils.js';
import { glowSprite } from '../render/textures.js';
import { applyGlbPose } from './lilith-glb.js';

export const NYMERA_GLB_URL = new URL('../../assets/models/nymera.glb', import.meta.url).href;
export const NYMERA_MODEL_HEIGHT = 1.9;
export const NYMERA_GAME_HEIGHT = 1.78;

// Bind conferido (Y-up, olhando +Z, braços em T no ±X). A = +X, B = −X.
export const NYMERA_BONES = {
  pelvis: 'Bone_000',
  spine: 'Bone_003',
  chest: 'Bone_002',
  upperChest: 'Bone_001',
  neck: 'Bone_021',
  head: 'Bone_020',
  clavA: 'Bone_015',
  shA: 'Bone_014',
  elA: 'Bone_013',
  handA: 'Bone_012',
  clavB: 'Bone_019',
  shB: 'Bone_018',
  elB: 'Bone_017',
  handB: 'Bone_016',
  hipA: 'Bone_011',
  knA: 'Bone_010',
  ankleA: 'Bone_009',
  footA: 'Bone_008',
  hipB: 'Bone_007',
  knB: 'Bone_006',
  ankleB: 'Bone_005',
  footB: 'Bone_004',
};

const S = NYMERA_GAME_HEIGHT / NYMERA_MODEL_HEIGHT;
const DIMS = {
  hip: 1.054 * S, thigh: 0.438 * S, shin: 0.416 * S, foot: 0.06,
  torso: 0.55, shoulder: 0.25, uarm: 0.170 * S, farm: 0.141 * S, armR: 0.06, legR: 0.08, hipW: 0.10,
};

const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _axis = new THREE.Vector3();

let _promise = null;
let _gltf = null;
let _error = null;

export function getCachedNymera() { return _gltf; }
export function nymeraLoadError() { return _error; }

export function preloadNymera(url = NYMERA_GLB_URL) {
  if (_gltf) return Promise.resolve(_gltf);
  if (_promise) return _promise;
  _promise = new Promise((resolve) => {
    const loader = new GLTFLoader();
    const done = (g, err) => {
      if (g) { _gltf = g; _error = null; }
      else { _gltf = null; _error = err || new Error('falha ao carregar Nymera'); console.warn('[sanguinarium] Nymera GLB:', _error); }
      resolve(_gltf);
    };
    const t = setTimeout(() => done(null, new Error('timeout ao carregar Nymera GLB')), 20000);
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

function iceDagger() {
  const g = new THREE.Group();
  const ice = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, roughness: 0.22, metalness: 0.25, emissive: 0x3a80b0, emissiveIntensity: 0.35 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8aa0b8, roughness: 0.4, metalness: 0.55 });
  ice.userData.shared = true; trim.userData.shared = true;
  // osso da mão no SmartRig aponta +Y: a lâmina segue o osso
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 6), trim);
  h.position.y = 0.04; g.add(h);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.02), trim);
  guard.position.y = 0.09; g.add(guard);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.32, 4), ice);
  blade.position.y = 0.25; g.add(blade);
  g.position.set(0, 0.04, 0.01);
  return g;
}

export function buildNymeraGlb(gltf, alt = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const stand = new THREE.Group();
  body.add(stand);

  const avatar = cloneSkeleton(gltf.scene);
  const scale = NYMERA_GAME_HEIGHT / NYMERA_MODEL_HEIGHT;
  avatar.scale.setScalar(scale);
  stand.add(avatar);

  const bones = {};
  const rest = {};
  for (const [k, name] of Object.entries(NYMERA_BONES)) {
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
      if (alt && m.color) m.color.offsetHSL(-0.06, 0.06, -0.02);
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

  // o modelo não traz adagas: versões procedurais presas às mãos
  const daggers = [];
  for (const h of [rig.handA, rig.handB]) {
    if (!h) continue;
    const d = iceDagger();
    h.add(d);
    daggers.push(d);
  }
  if (daggers[0]) {
    rig.weaponTip = new THREE.Object3D();
    rig.weaponTip.position.set(0, 0.38, 0);
    daggers[0].add(rig.weaponTip);
    rig.weapon = daggers[0];
  } else if (rig.handA) {
    rig.weaponTip = new THREE.Object3D();
    rig.weaponTip.position.set(0, 0.12, 0);
    rig.handA.add(rig.weaponTip);
    rig.weapon = rig.handA;
  } else {
    rig.weaponTip = new THREE.Object3D();
    body.add(rig.weaponTip);
    rig.weapon = body;
  }
  rig.daggers = daggers;

  const iceMat = new THREE.MeshStandardMaterial({ color: 0x8ad8ff, roughness: 0.2, metalness: 0.2, emissive: 0x206080, emissiveIntensity: 0.45 });
  iceMat.userData.shared = true;
  const orbs = new THREE.Group();
  (rig.chest || stand).add(orbs);
  orbs.position.set(0, 0.08, 0);
  const og = new THREE.SpriteMaterial({ map: glowSprite('#80d8ff'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.65 });
  og.userData.shared = true;
  for (let i = 0; i < 3; i++) {
    const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), iceMat);
    const g = new THREE.Sprite(og);
    g.scale.set(0.16, 0.16, 1);
    o.add(g);
    o.userData.ph = (i / 3) * Math.PI * 2;
    orbs.add(o);
  }
  rig.orbs = orbs;

  const flames = new THREE.Group();
  (rig.chest || stand).add(flames);
  flames.position.set(0, 0.08, -0.04);
  flames.visible = false;
  const fmat = new THREE.SpriteMaterial({ map: glowSprite('#9ae8ff'), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 });
  fmat.userData.shared = true;
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(fmat);
    const a = (i / 5 - 0.5) * 2.4;
    sp.position.set(Math.sin(a) * 0.26, Math.cos(a) * 0.1, -0.08);
    flames.add(sp);
  }
  rig.flames = flames;

  const blood = new THREE.MeshStandardMaterial({ color: 0x5a0000, roughness: 0.35, emissive: 0x200000 });
  blood.userData.shared = true;
  const bruise = new THREE.MeshStandardMaterial({ color: 0x30304a, roughness: 0.9, transparent: true, opacity: 0.7 });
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
  addWound(1, rig.chest, new THREE.BoxGeometry(0.12, 0.02, 0.02), blood, [0.04, 0.04, 0.12], [0, 0, 0.4]);
  addWound(1, rig.head, new THREE.BoxGeometry(0.02, 0.07, 0.02), blood, [0.04, 0.0, 0.1]);
  addWound(2, rig.chest, new THREE.SphereGeometry(0.07, 8, 6), bruise, [-0.08, 0, 0.12], null, [1, 1, 0.3]);
  addWound(2, rig.shA, new THREE.BoxGeometry(0.025, 0.14, 0.025), blood, [0, 0.1, 0.04]);
  addWound(3, rig.chest, new THREE.SphereGeometry(0.1, 10, 8), blood, [0.02, 0, 0.13], null, [1, 1.3, 0.3]);
  addWound(3, rig.head, new THREE.SphereGeometry(0.07, 8, 6), blood, [-0.03, 0, 0.09], null, [1, 1.4, 0.4]);

  const fighter = {
    charId: 'nymera', root, rig, mats: { furyEmissive: furyMats, furyColor: 0x80d8ff, blood, skin: skinMats[0] }, dims: DIMS, tier: 0, furyOn: false, glb: true,
    setDamageTier(t) {
      if (t === this.tier) return;
      this.tier = t;
      for (const k of [1, 2, 3]) for (const m of dmg[k]) m.visible = t >= k;
      skinMats.forEach((m) => {
        if (!m.userData.baseColor) return;
        m.color.copy(m.userData.baseColor).lerp(new THREE.Color(0x1a3048), t * 0.1);
      });
    },
    setFury(on, time = 0) {
      // Fúria segura: emissive fixo e baixo, para a textura de gelo não estourar.
      this.furyOn = on;
      const pulse = on ? 0.16 + Math.sin(time * 8) * 0.05 : 0;
      for (const m of furyMats) {
        if (on) {
          m.emissive.setHex(0x0a2030);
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
      // saia/cabelo não têm ossos próprios: balanço atrasado só em spine/chest (já posados)
      this._swayX = (this._swayX ?? 0) + (((Math.sin(time * 2.0) * 0.04 + fwd * 0.06) - (this._swayX ?? 0)) * Math.min(1, dt * 6));
      this._swayZ = (this._swayZ ?? 0) + (((Math.cos(time * 1.5) * 0.025) - (this._swayZ ?? 0)) * Math.min(1, dt * 5));
      const sway = (rb, x, z) => {
        if (!rb || !rb.bone) return;
        rb.bone.quaternion
          .multiply(_q2.setFromAxisAngle(_axis.set(1, 0, 0), x))
          .multiply(_q.setFromAxisAngle(_axis.set(0, 0, 1), z));
      };
      sway(rig.rest && rig.rest.spine, this._swayX * 0.45, this._swayZ * 0.35);
      sway(rig.rest && rig.rest.chest, this._swayX * 0.7, this._swayZ * 0.55);
      if (rig.orbs) {
        const sp = this.furyOn ? 4.8 : 1.8, r = this.furyOn ? 0.5 : 0.38;
        rig.orbs.children.forEach((o) => {
          const a = time * sp + o.userData.ph;
          o.position.set(Math.cos(a) * r, Math.sin(a * 2.2) * 0.12, Math.sin(a) * r * 0.75);
        });
      }
      if (rig.flames) {
        rig.flames.visible = this.furyOn;
        if (this.furyOn) {
          rig.flames.children.forEach((f, i) => {
            const k = 0.8 + Math.sin(time * 21 + i * 1.5) * 0.25;
            f.scale.set(0.28 * k, 0.5 * k, 1);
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
