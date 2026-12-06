// Plantio visual dos pés no chão e sombra de contato (blob).
// Só afeta a malha: a simulação continua com y = 0 no solo.
// Causa da flutuação (v0.12): nos GLB o stand só sobe com py/lift e não
// acompanha o retarget das pernas; nos procedurais d.foot (0,06) é menor que
// a sola real (~0,08), então o pé entra ou sobra conforme o lutador; e no
// preset baixo (ou quando o governador desliga o shadow map) não há sombra
// de contato, o que faz o lutador parecer flutuando mesmo com o pé no chão.
import * as THREE from 'three';

const _v = new THREE.Vector3();
const SOLE_EPS = 0.004;
const MAX_SHIFT = 0.35;

function ankleWorlds(fm, out = []) {
  out.length = 0;
  for (const a of [fm.rig && fm.rig.ankleA, fm.rig && fm.rig.ankleB]) {
    if (!a) continue;
    const v = new THREE.Vector3();
    a.getWorldPosition(v);
    out.push(v);
  }
  return out;
}

function boxCornersWorld(o, fn) {
  if (!o.isMesh || o.isSprite || !o.geometry) return;
  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
  const b = o.geometry.boundingBox;
  if (!b) return;
  const cs = [
    [b.min.x, b.min.y, b.min.z], [b.min.x, b.min.y, b.max.z],
    [b.min.x, b.max.y, b.min.z], [b.min.x, b.max.y, b.max.z],
    [b.max.x, b.min.y, b.min.z], [b.max.x, b.min.y, b.max.z],
    [b.max.x, b.max.y, b.min.z], [b.max.x, b.max.y, b.max.z],
  ];
  for (const p of cs) {
    _v.set(p[0], p[1], p[2]);
    o.localToWorld(_v);
    fn(_v);
  }
}

/** Só malhas dos tornozelos (procedural). Evita espada, saia e props no XZ do pé. */
function footMinFromAnkleMeshes(ankles) {
  let minY = Infinity;
  for (const a of ankles) {
    if (!a) continue;
    a.traverse((o) => {
      boxCornersWorld(o, (w) => { if (w.y < minY) minY = w.y; });
    });
  }
  return minY;
}

function footMinNearAnkles(root, aw) {
  let minY = Infinity;
  root.traverse((o) => {
    boxCornersWorld(o, (w) => {
      for (const a of aw) {
        if (Math.hypot(w.x - a.x, w.z - a.z) < 0.42 && w.y < a.y + 0.06) {
          if (w.y < minY) minY = w.y;
        }
      }
    });
  });
  return minY;
}

/** Mede a distância tornozelo–sola no bind (antes de applyPose). */
export function captureBindSole(fm) {
  if (!fm || !fm.root || !fm.rig) return;
  fm.root.updateMatrixWorld(true);
  const aw = ankleWorlds(fm);
  if (!aw.length) { fm.soleOffset = fm.dims?.foot || 0.08; fm.bindFootY = 0; return; }
  const ankleMin = Math.min(...aw.map((v) => v.y));
  let footMin = fm.glb ? footMinNearAnkles(fm.root, aw) : footMinFromAnkleMeshes([fm.rig.ankleA, fm.rig.ankleB]);
  if (!Number.isFinite(footMin)) footMin = ankleMin - (fm.dims?.foot || 0.08);
  fm.soleOffset = Math.max(0.02, Math.min(0.28, ankleMin - footMin));
  fm.bindFootY = footMin;
}

export function lowestSoleY(fm) {
  if (!fm || !fm.root) return null;
  fm.root.updateMatrixWorld(true);
  const aw = ankleWorlds(fm);
  if (!aw.length) return null;
  const ankleMin = Math.min(...aw.map((v) => v.y));
  const off = fm.soleOffset != null ? fm.soleOffset : (fm.dims?.foot || 0.08);
  if (fm.glb) return ankleMin - off;
  // procedurais: malha do pé é filha do tornozelo (não é skinned) — usa o canto real
  let meshMin = footMinFromAnkleMeshes([fm.rig.ankleA, fm.rig.ankleB]);
  if (!Number.isFinite(meshMin)) meshMin = ankleMin - off;
  return meshMin;
}

/** Ajusta body.y para a sola apoiar no chão. Chamar depois de applyPose e root.position. */
export function plantFeet(fm, floorY = 0, onGround = true) {
  if (!fm || !onGround) return 0;
  if (fm.soleOffset == null) captureBindSole(fm);
  const sole = lowestSoleY(fm);
  if (sole == null) return 0;
  const dy = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, (floorY + SOLE_EPS) - sole));
  if (Math.abs(dy) < 0.0004) return 0;
  if (fm.rig && fm.rig.body) fm.rig.body.position.y += dy;
  else fm.root.position.y += dy;
  return dy;
}

export function onGroundVisual(f, anim) {
  if (!f) return false;
  if (f.hidden) return false;
  if ((f.y || 0) > 0.08) return false;
  if (anim && (anim.air || (anim.lie || 0) > 0.35 || (anim.flip || 0) > 0.4)) return false;
  const st = f.state;
  if (st === 'air' || st === 'juggle' || st === 'thrown') return false;
  return true;
}

let _blobTex = null;
function blobTexture() {
  if (_blobTex) return _blobTex;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 30);
  grd.addColorStop(0, 'rgba(0,0,0,0.7)');
  grd.addColorStop(0.45, 'rgba(0,0,0,0.4)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  _blobTex = new THREE.CanvasTexture(c);
  _blobTex.colorSpace = THREE.SRGBColorSpace;
  return _blobTex;
}

/** Sombra de contato sempre visível (também no preset baixo, sem shadow map). */
export function createContactShadow() {
  const geo = new THREE.CircleGeometry(1, 20);
  const map = blobTexture();
  const mat = new THREE.MeshBasicMaterial({
    map,
    color: 0x000000,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    fog: true,
  });
  if (!map) mat.opacity = 0.35;
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  m.renderOrder = 2;
  m.frustumCulled = false;
  m.name = 'contactShadow';
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

export function updateContactShadow(mesh, f, anim, floorY = 0) {
  if (!mesh || !f) return;
  if (f.hidden) { mesh.visible = false; return; }
  mesh.visible = true;
  const air = Math.max(0, f.y || 0);
  const w = (f.ch && f.ch.width) || 0.9;
  const scale = (0.42 + w * 0.18) * (1 / (1 + air * 1.35));
  mesh.scale.set(scale, scale, 1);
  mesh.position.set(f.x, floorY + 0.012, (anim && anim.zoff) || 0);
  const mat = mesh.material;
  if (mat) mat.opacity = 0.58 * (1 / (1 + air * 2.2));
}

export function disposeContactShadow(mesh) {
  if (!mesh) return;
  if (mesh.parent) mesh.parent.remove(mesh);
  if (mesh.geometry) mesh.geometry.dispose();
  // textura do blob é compartilhada
}
