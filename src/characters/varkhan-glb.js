// Varkhan: modelo GLB do autor, dirigido pelo animador procedural do jogo (retarget nas ossadas).
// Sem clips baked. Se o carregamento falhar, buildFighter cai no placeholder.
// O mesh não inclui o machado: o machado procedural do Carrasco fica preso à mão B.
import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { clone as cloneSkeleton } from '../../vendor/SkeletonUtils.js';
import { glowSprite } from '../render/textures.js';
import { applyGlbPose } from './lilith-glb.js';

export const VARKHAN_GLB_URL = new URL('../../assets/models/varkhan.glb', import.meta.url).href;
export const VARKHAN_MODEL_HEIGHT = 1.7;
export const VARKHAN_GAME_HEIGHT = 1.95;

// Bind conferido (Y-up, olhando +Z, braços em T no ±X). A = +X, B = −X.
// Bone_001 é pai da coluna e das duas pernas — não girar para pano.
export const VARKHAN_BONES = {
  pelvis: 'Bone_000',
  spine: 'Bone_004',
  chest: 'Bone_003',
  upperChest: 'Bone_002',
  neck: 'Bone_017',
  midNeck: 'Bone_016',
  head: 'Bone_015',
  clavA: 'Bone_027',
  shA: 'Bone_026',
  elA: 'Bone_025',
  wristA: 'Bone_024',
  handA: 'Bone_023',
  clavB: 'Bone_022',
  shB: 'Bone_021',
  elB: 'Bone_020',
  wristB: 'Bone_019',
  handB: 'Bone_018',
  hipA: 'Bone_009',
  knA: 'Bone_008',
  ankleA: 'Bone_007',
  hipB: 'Bone_014',
  knB: 'Bone_013',
  ankleB: 'Bone_012',
};

const S = VARKHAN_GAME_HEIGHT / VARKHAN_MODEL_HEIGHT;
const DIMS = {
  hip: 0.933 * S, thigh: 0.399 * S, shin: 0.385 * S, foot: 0.06,
  torso: 0.55, shoulder: 0.26, uarm: 0.166 * S, farm: 0.152 * S, armR: 0.07, legR: 0.09, hipW: 0.13,
};

const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _axis = new THREE.Vector3();

let _promise = null;
let _gltf = null;
let _error = null;

export function getCachedVarkhan() { return _gltf; }
export function varkhanLoadError() { return _error; }

export function preloadVarkhan(url = VARKHAN_GLB_URL) {
  if (_gltf) return Promise.resolve(_gltf);
  if (_promise) return _promise;
  _promise = new Promise((resolve) => {
    const loader = new GLTFLoader();
    const done = (g, err) => {
      if (g) { _gltf = g; _error = null; }
      else { _gltf = null; _error = err || new Error('falha ao carregar Varkhan'); console.warn('[sanguinarium] Varkhan GLB:', _error); }
      resolve(_gltf);
    };
    const t = setTimeout(() => done(null, new Error('timeout ao carregar Varkhan GLB')), 20000);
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

function std(color, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2, ...extra });
  m.userData.shared = true;
  return m;
}

function mk(parent, geo, mat, pos, rot, scl) {
  const m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scl) m.scale.set(...scl);
  parent.add(m);
  return m;
}

// Machado do Carrasco: mesma construção do placeholder (eixo +Z),
// depois rotacionado para o +Y do osso da mão no SmartRig.
function buildCarrascoAxe(hand) {
  const iron = std(0x6a6e74, { metalness: 0.85, roughness: 0.35 });
  const darkIron = std(0x2a2c30, { metalness: 0.8, roughness: 0.4 });
  const wood = std(0x4a3020, { roughness: 0.8, metalness: 0.05 });
  const leather = std(0x3a2418, { roughness: 0.7 });
  const blade = std(0x8a9098, { metalness: 0.9, roughness: 0.22 });
  const blood = std(0x5a0000, { roughness: 0.35, emissive: 0x200000 });

  const weapon = new THREE.Group();
  // +Y da mão = dedos; rotX +90 faz o cabo (eixo +Z local) seguir os dedos.
  weapon.position.set(0.0, 0.05, 0.02);
  weapon.rotation.set(Math.PI / 2, 0, 0);
  weapon.scale.setScalar(0.82);
  hand.add(weapon);

  mk(weapon, new THREE.CylinderGeometry(0.03, 0.036, 1.3, 8), wood, [0, 0, 0.38], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) mk(weapon, new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8), leather, [0, 0, -0.12 + i * 0.07], [Math.PI / 2, 0, 0]);
  for (const z of [0.55, 0.85]) mk(weapon, new THREE.CylinderGeometry(0.042, 0.042, 0.03, 8), iron, [0, 0, z], [Math.PI / 2, 0, 0]);

  const shape = new THREE.Shape();
  shape.moveTo(0, 0.06); shape.lineTo(0.0, -0.09); shape.quadraticCurveTo(-0.12, -0.36, 0.2, -0.56);
  shape.lineTo(0.24, -0.47); shape.lineTo(0.27, -0.5);
  shape.quadraticCurveTo(0.33, -0.22, 0.33, 0.06); shape.lineTo(0.28, 0.1); shape.lineTo(0.3, 0.16); shape.quadraticCurveTo(0.16, 0.08, 0, 0.06);
  const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 1 });
  const bl = mk(weapon, bladeGeo, blade, [0.015, 0, 0.82], [0, -Math.PI / 2, 0]);
  bl.scale.set(1.25, 1.25, 1);
  mk(weapon, new THREE.ConeGeometry(0.035, 0.22, 6), darkIron, [0, 0.14, 0.94], [0, 0, 0]);
  mk(weapon, new THREE.BoxGeometry(0.035, 0.4, 0.02), blood, [0, -0.38, 1.08], [0.5, 0, 0]);
  mk(weapon, new THREE.SphereGeometry(0.05, 8, 6), iron, [0, 0, 1.03]);
  mk(weapon, new THREE.ConeGeometry(0.03, 0.1, 6), iron, [0, 0, -0.32], [-Math.PI / 2, 0, 0]);

  const weaponTip = new THREE.Object3D();
  weaponTip.position.set(0, -0.32, 1.0);
  weapon.add(weaponTip);

  const flames = new THREE.Group();
  weapon.add(flames);
  flames.visible = false;
  const fmat = new THREE.SpriteMaterial({ map: glowSprite('#ff6010'), blending: THREE.AdditiveBlending, depthWrite: false });
  fmat.userData.shared = true;
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Sprite(fmat);
    sp.position.set(0, -0.1 - i * 0.09, 0.95 + Math.sin(i) * 0.05);
    sp.scale.set(0.35, 0.5, 1);
    flames.add(sp);
  }
  return { weapon, weaponTip, flames };
}

export function buildVarkhanGlb(gltf, alt = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const stand = new THREE.Group();
  body.add(stand);

  const avatar = cloneSkeleton(gltf.scene);
  const scale = VARKHAN_GAME_HEIGHT / VARKHAN_MODEL_HEIGHT;
  avatar.scale.setScalar(scale);
  stand.add(avatar);

  const bones = {};
  const rest = {};
  for (const [k, name] of Object.entries(VARKHAN_BONES)) {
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
      if (alt && m.color) m.color.offsetHSL(0.03, 0.05, -0.04);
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

  const axeHand = rig.handB || rig.handA;
  if (axeHand) {
    const axe = buildCarrascoAxe(axeHand);
    Object.assign(rig, axe);
  } else {
    rig.weaponTip = new THREE.Object3D();
    body.add(rig.weaponTip);
    rig.weapon = body;
    rig.flames = new THREE.Group();
    body.add(rig.flames);
    rig.flames.visible = false;
  }

  const blood = new THREE.MeshStandardMaterial({ color: 0x5a0000, roughness: 0.35, emissive: 0x200000 });
  blood.userData.shared = true;
  const bruise = new THREE.MeshStandardMaterial({ color: 0x3a1a18, roughness: 0.9, transparent: true, opacity: 0.7 });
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
  addWound(1, rig.chest, new THREE.BoxGeometry(0.16, 0.025, 0.02), blood, [0.05, 0.05, 0.16], [0, 0, 0.5]);
  addWound(1, rig.head, new THREE.BoxGeometry(0.14, 0.03, 0.025), blood, [0, 0.08, 0.1], [0, 0, 0.4]);
  addWound(2, rig.chest, new THREE.SphereGeometry(0.08, 8, 6), bruise, [-0.08, 0, 0.14], null, [1, 1, 0.3]);
  addWound(2, rig.shB, new THREE.BoxGeometry(0.025, 0.16, 0.03), blood, [0, 0.1, 0.04]);
  addWound(3, rig.chest, new THREE.SphereGeometry(0.12, 10, 8), blood, [0, 0.02, 0.16], null, [1, 1.3, 0.3]);
  addWound(3, rig.head, new THREE.SphereGeometry(0.09, 8, 6), blood, [0.04, 0, 0.1], null, [1, 1.4, 0.4]);

  const fighter = {
    charId: 'varkhan', root, rig, mats: { furyEmissive: furyMats, furyColor: 0xff4a00, blood, skin: skinMats[0] }, dims: DIMS, tier: 0, furyOn: false, glb: true,
    setDamageTier(t) {
      if (t === this.tier) return;
      this.tier = t;
      for (const k of [1, 2, 3]) for (const m of dmg[k]) m.visible = t >= k;
      skinMats.forEach((m) => {
        if (!m.userData.baseColor) return;
        m.color.copy(m.userData.baseColor).lerp(new THREE.Color(0x5a0a08), t * 0.1);
      });
    },
    setFury(on, time = 0) {
      // Fúria segura: laranja escuro fixo, pulso baixo — a textura da armadura permanece visível.
      this.furyOn = on;
      const pulse = on ? 0.07 + Math.sin(time * 8) * 0.025 : 0;
      for (const m of furyMats) {
        if (on) {
          m.emissive.setHex(0x140804);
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
      // capa/correntes decorativas já estão no mesh; só um balanço atrasado em spine/chest.
      // NÃO gira Bone_001 — ele é pai da coluna e das pernas.
      this._coatX = (this._coatX ?? 0) + (((Math.sin(time * 1.7) * 0.04 + fwd * 0.06) - (this._coatX ?? 0)) * Math.min(1, dt * 5.5));
      this._coatZ = (this._coatZ ?? 0) + (((Math.cos(time * 1.25) * 0.025) - (this._coatZ ?? 0)) * Math.min(1, dt * 4.5));
      const sway = (rb, x, z) => {
        if (!rb || !rb.bone) return;
        rb.bone.quaternion
          .multiply(_q2.setFromAxisAngle(_axis.set(1, 0, 0), x))
          .multiply(_q.setFromAxisAngle(_axis.set(0, 0, 1), z));
      };
      sway(rig.rest && rig.rest.spine, this._coatX * 0.5, this._coatZ * 0.35);
      sway(rig.rest && rig.rest.chest, this._coatX * 0.8, this._coatZ * 0.6);
      if (rig.flames) {
        rig.flames.visible = this.furyOn;
        if (this.furyOn) {
          rig.flames.children.forEach((f, i) => {
            const k = 0.8 + Math.sin(time * 18 + i * 1.3) * 0.28;
            f.scale.set(0.3 * k, 0.46 * k, 1);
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
