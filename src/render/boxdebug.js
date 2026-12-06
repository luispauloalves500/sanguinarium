// Overlay de hitboxes/hurtboxes/pushboxes (apenas visual; a simulação não depende disto).
import * as THREE from 'three';

const COLORS = {
  hurt: { head: 0x66ddff, torso: 0x44aa88, arm: 0x88cc44, leg: 0xddaa44, push: 0x6688aa },
  hit: { punch: 0xff3355, kick: 0xff6622, weapon: 0xffcc22, power: 0xcc44ff },
  push: 0x4466aa,
};

function colorOf(item) {
  if (item.kind === 'hit') return COLORS.hit[item.part] || 0xff3355;
  if (item.kind === 'push') return COLORS.push;
  return COLORS.hurt[item.part] || 0x44aa88;
}

function makeRect(mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
  g.setIndex([0, 1, 1, 2, 2, 3, 3, 0,  4, 5, 5, 6, 6, 7, 7, 4,  0, 4, 1, 5, 2, 6, 3, 7]);
  return new THREE.LineSegments(g, mat);
}

function writeRect(mesh, box, z = 0.15, depth = 0.18) {
  const [x0, y0, x1, y1] = box;
  const z0 = z - depth / 2, z1 = z + depth / 2;
  const p = mesh.geometry.attributes.position.array;
  const pts = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ];
  for (let i = 0; i < 8; i++) { p[i * 3] = pts[i][0]; p[i * 3 + 1] = pts[i][1]; p[i * 3 + 2] = pts[i][2]; }
  mesh.geometry.attributes.position.needsUpdate = true;
  mesh.geometry.computeBoundingSphere();
}

export class BoxDebug {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.visible = false;
    this.scene.add(this.root);
    this.pool = [];
    this.enabled = false;
  }
  setEnabled(on) {
    this.enabled = !!on;
    this.root.visible = this.enabled;
  }
  update(items) {
    if (!this.enabled) {
      for (const m of this.pool) m.visible = false;
      return;
    }
    const list = items || [];
    while (this.pool.length < list.length) {
      const mat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false });
      mat.userData.shared = true;
      const mesh = makeRect(mat);
      mesh.frustumCulled = false;
      this.root.add(mesh);
      this.pool.push(mesh);
    }
    for (let i = 0; i < this.pool.length; i++) {
      const mesh = this.pool[i];
      if (i >= list.length) { mesh.visible = false; continue; }
      const it = list[i];
      mesh.visible = true;
      mesh.material.color.setHex(colorOf(it));
      mesh.material.opacity = it.kind === 'hit' ? 0.95 : it.kind === 'push' ? 0.35 : 0.7;
      writeRect(mesh, it.box);
    }
  }
  dispose() {
    this.scene.remove(this.root);
    for (const m of this.pool) {
      if (m.geometry) m.geometry.dispose();
      if (m.material) m.material.dispose();
    }
    this.pool.length = 0;
  }
}
