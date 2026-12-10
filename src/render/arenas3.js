// Arenas adicionais do GDD (§10): fundo 2.5D + chão/adereços 3D, reusando interativos da simulação.
import * as THREE from 'three';
import { add, std, setupShadow, edgeChains, edgeVents, edgeStatues } from './arenas.js';
import { edgeAltars, edgeGuardians } from './arenas2.js';
import { attachBackdrop } from './backdrop.js';
import { sandTexture, iceTexture, forestFloorTexture, stoneWallTexture, tileTexture, lavaTexture, glowSprite } from './textures.js';

export const GDD_ARENA_IDS = [
  'manicomio', 'navio', 'laboratorio', 'cemiterio_congelado',
  'tumba', 'floresta', 'castelo', 'trono',
];

const CFG = {
  manicomio: { theme: 'manicomio', hemi: [0xc0b8c8, 0x1a1018, 0.7], key: [0xe0d0c0, 1.8, 3, 10, 6], rim: [0x8060a0, 1.0, -5, 4, -6], interact: 'statue', hazard: 'lava' },
  navio: { theme: 'navio', hemi: [0xa0b8d0, 0x081018, 0.8], key: [0xc8d8f0, 2.0, 4, 9, 7], rim: [0x406080, 1.2, -6, 4, -7], interact: 'vault', hazard: 'lava' },
  laboratorio: { theme: 'laboratorio', hemi: [0x80c0d0, 0x061018, 0.7], key: [0xa0e0ff, 1.9, 3, 10, 6], rim: [0x30e0ff, 1.3, -4, 5, -6], interact: 'spirit', hazard: 'shatter' },
  cemiterio_congelado: { theme: 'cemiterio_congelado', hemi: [0xe0f0ff, 0x203040, 1.1], key: [0xf4fbff, 2.6, 5, 11, 7], rim: [0xa0d0f0, 1.5, -5, 5, -7], interact: 'spirit', hazard: 'shatter' },
  tumba: { theme: 'tumba', hemi: [0xe8c080, 0x2a1808, 0.8], key: [0xffe0a0, 2.2, 4, 11, 6], rim: [0xc89030, 1.2, -6, 4, -6], interact: 'statue', hazard: 'lava' },
  floresta: { theme: 'floresta', hemi: [0xffd0c8, 0x6a3840, 1.7], key: [0xffe0d0, 3.2, 2, 12, 9], rim: [0xff6070, 1.4, -5, 5, -7], interact: 'spirit', hazard: 'shatter' },
  castelo: { theme: 'castelo', hemi: [0xc8b8d0, 0x100c14, 0.75], key: [0xe8d8c0, 2.0, 4, 10, 6], rim: [0xc8a048, 1.1, -6, 5, -6], interact: 'vault', hazard: 'lava' },
  trono: { theme: 'trono', hemi: [0xc080e0, 0x140018, 0.7], key: [0xe0a0ff, 2.0, 3, 10, 6], rim: [0xff40c0, 1.4, -5, 5, -7], interact: 'statue', hazard: 'lava' },
};

function lights(g, c, quality) {
  const hemi = new THREE.HemisphereLight(c.hemi[0], c.hemi[1], c.hemi[2]); g.add(hemi);
  const key = new THREE.DirectionalLight(c.key[0], c.key[1]);
  key.position.set(c.key[2], c.key[3], c.key[4]); key.castShadow = quality !== 'baixa';
  setupShadow(key); g.add(key); g.add(key.target);
  const rim = new THREE.DirectionalLight(c.rim[0], c.rim[1]); rim.position.set(c.rim[2], c.rim[3], c.rim[4]); g.add(rim);
}

function floorOf(g, id) {
  if (id === 'navio') {
    add(g, new THREE.PlaneGeometry(40, 18), std(0x6a4a32, { map: sandTexture(), roughness: 0.85 }), [0, 0, -2], [-Math.PI / 2, 0, 0]).name = 'floor';
    // tábuas
    const plank = std(0x3a2818, { roughness: 0.95 });
    for (let i = -8; i <= 8; i++) add(g, new THREE.BoxGeometry(0.12, 0.04, 16), plank, [i * 1.1, 0.02, -2]);
    return;
  }
  if (id === 'laboratorio') {
    add(g, new THREE.PlaneGeometry(40, 18), std(0xffffff, { map: tileTexture(), roughness: 0.3, metalness: 0.5, color: 0x8aa8b0 }), [0, 0, -2], [-Math.PI / 2, 0, 0]).name = 'floor';
    return;
  }
  if (id === 'cemiterio_congelado') {
    add(g, new THREE.PlaneGeometry(40, 18), std(0xffffff, { map: iceTexture(), roughness: 0.28, metalness: 0.22, color: 0xeaf4fa }), [0, 0, -2], [-Math.PI / 2, 0, 0]).name = 'floor';
    return;
  }
  if (id === 'tumba') {
    add(g, new THREE.PlaneGeometry(40, 18), std(0xffffff, { map: sandTexture(), roughness: 0.9, color: 0xc8a050 }), [0, 0, -2], [-Math.PI / 2, 0, 0]).name = 'floor';
    return;
  }
  if (id === 'floresta') {
    add(g, new THREE.PlaneGeometry(40, 18), std(0xffffff, { map: forestFloorTexture(), roughness: 0.85, color: 0xffffff, emissive: 0x3a1814, emissiveIntensity: 0.35 }), [0, 0, -2], [-Math.PI / 2, 0, 0]).name = 'floor';
    return;
  }
  if (id === 'manicomio') {
    add(g, new THREE.PlaneGeometry(40, 18), std(0xffffff, { map: tileTexture(), roughness: 0.7, color: 0x8a8088 }), [0, 0, -2], [-Math.PI / 2, 0, 0]).name = 'floor';
    return;
  }
  if (id === 'castelo') {
    add(g, new THREE.PlaneGeometry(40, 18), std(0xffffff, { map: tileTexture(), roughness: 0.45, metalness: 0.2 }), [0, 0, -2], [-Math.PI / 2, 0, 0]).name = 'floor';
    add(g, new THREE.PlaneGeometry(4, 16), std(0x4a1020, { roughness: 0.95 }), [0, 0.006, -4], [-Math.PI / 2, 0, 0]);
    return;
  }
  // trono
  add(g, new THREE.PlaneGeometry(40, 18), std(0xffffff, { map: tileTexture(), roughness: 0.4, metalness: 0.35, color: 0x4a3058 }), [0, 0, -2], [-Math.PI / 2, 0, 0]).name = 'floor';
}

function props(g, updaters, id, quality, stone) {
  const low = quality === 'baixa';
  if (id === 'manicomio') {
    const iron = std(0x2a2a32, { metalness: 0.7, roughness: 0.4 });
    for (const x of [-8, -3, 3, 8]) {
      add(g, new THREE.BoxGeometry(1.6, 2.2, 0.12), iron, [x, 1.1, -8.5], [0, 0, 0], { cast: true, receive: true });
      for (let i = 0; i < 5; i++) add(g, new THREE.BoxGeometry(0.06, 2.0, 0.06), iron, [x - 0.6 + i * 0.3, 1.05, -8.4]);
    }
    return;
  }
  if (id === 'navio') {
    const wood = std(0x4a3018, { roughness: 0.9 });
    add(g, new THREE.CylinderGeometry(0.28, 0.32, 9, 8), wood, [0, 4.5, -9], [0, 0, 0], { cast: true, receive: true });
    add(g, new THREE.BoxGeometry(0.15, 0.15, 8), wood, [0, 8.4, -9]);
    const sail = std(0xc8bca8, { roughness: 0.95, transparent: true, opacity: 0.85 });
    add(g, new THREE.PlaneGeometry(5, 5.5), sail, [0, 5.2, -9.1]);
    const barrel = std(0x5a3a20);
    for (const x of [-5, 5, -7, 7]) add(g, new THREE.CylinderGeometry(0.45, 0.48, 0.8, 10), barrel, [x, 0.4, -7.5], [0, 0, 0], { cast: true, receive: true });
    return;
  }
  if (id === 'laboratorio') {
    const metal = std(0x3a5860, { metalness: 0.7, roughness: 0.3 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x30e0ff, transparent: true, opacity: 0.35, emissive: 0x103040, roughness: 0.2 });
    for (const x of [-7, -2.5, 2.5, 7]) {
      add(g, new THREE.CylinderGeometry(0.7, 0.7, 2.4, 12), glass, [x, 1.2, -8.2], [0, 0, 0], { cast: false, receive: true });
      add(g, new THREE.CylinderGeometry(0.74, 0.74, 0.12, 12), metal, [x, 0.08, -8.2]);
      add(g, new THREE.CylinderGeometry(0.74, 0.74, 0.12, 12), metal, [x, 2.4, -8.2]);
      const pl = new THREE.PointLight(0x30e0ff, 8, 8, 1.8); pl.position.set(x, 1.6, -8.2); g.add(pl);
      updaters.push((_dt, t) => { pl.intensity = 6 + Math.sin(t * 8 + x) * 3; });
    }
    return;
  }
  if (id === 'cemiterio_congelado') {
    const ice = std(0xc8e0f0, { roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.85 });
    const stoneG = std(0x8aa0b0, { map: stone });
    for (const x of [-8, -4.5, -1, 2.5, 6, 9]) {
      add(g, new THREE.BoxGeometry(0.7, 1.3, 0.22), stoneG, [x, 0.65, -8.4], [0, 0.2, 0], { cast: true, receive: true });
      if (!low) add(g, new THREE.ConeGeometry(0.18, 0.7, 6), ice, [x, 1.55, -8.3]);
    }
    for (const x of [-6, 6]) add(g, new THREE.ConeGeometry(0.5, 2.2, 6), ice, [x, 1.1, -6.5], [0, 0, 0], { cast: true, receive: true });
    return;
  }
  if (id === 'tumba') {
    const sand = std(0xb08a40, { map: stoneWallTexture('#b08a40', '#6a4a18') });
    for (const x of [-10, -5, 5, 10]) {
      add(g, new THREE.CylinderGeometry(0.55, 0.7, 5.2, 10), sand, [x, 2.6, -8.8], [0, 0, 0], { cast: true, receive: true });
      add(g, new THREE.BoxGeometry(1.4, 0.3, 1.4), sand, [x, 5.3, -8.8]);
    }
    const lavaTex = lavaTexture();
    const lavaMat = new THREE.MeshBasicMaterial({ map: lavaTex, color: 0xe8c060 });
    add(g, new THREE.CircleGeometry(1.6, 20), lavaMat, [0, 0.03, -8], [-Math.PI / 2, 0, 0]);
    updaters.push((dt) => { lavaTex.offset.x += dt * 0.01; });
    return;
  }
  if (id === 'floresta') {
    const bark = std(0x1a100c, { roughness: 0.95 });
    const leaf = std(0x1a080c, { roughness: 0.9 });
    const xs = low ? [-8, 0, 8] : [-10, -6, -2, 3, 7, 11];
    for (const x of xs) {
      add(g, new THREE.CylinderGeometry(0.35, 0.5, 6, 8), bark, [x, 3, -9], [0, 0, 0], { cast: true, receive: true });
      add(g, new THREE.SphereGeometry(1.6, 8, 6), leaf, [x, 6.2, -9], [0, 0, 0], { cast: true, receive: false });
    }
    const glow = new THREE.SpriteMaterial({ map: glowSprite('#ff3040'), blending: THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(glow); sp.position.set(0, 7.5, -11); sp.scale.set(4, 4, 1); g.add(sp);
    updaters.push((_dt, t) => { sp.scale.setScalar(3.6 + Math.sin(t * 2) * 0.4); });
    return;
  }
  if (id === 'castelo') {
    const stoneM = std(0x2a2430, { map: stoneWallTexture('#2a2430', '#100c14') });
    for (const x of [-9, -3, 3, 9]) {
      add(g, new THREE.BoxGeometry(1.4, 6, 1.4), stoneM, [x, 3, -9], [0, 0, 0], { cast: true, receive: true });
    }
    const banner = std(0x6a1020, { roughness: 0.9, side: THREE.DoubleSide });
    for (const x of [-6, 6]) add(g, new THREE.PlaneGeometry(1.4, 3.2), banner, [x, 3.2, -8.2]);
    return;
  }
  // trono
  const dark = std(0x2a1838, { map: stoneWallTexture('#2a1838', '#140818') });
  add(g, new THREE.BoxGeometry(3.2, 0.4, 1.6), dark, [0, 0.8, -9], [0, 0, 0], { cast: true, receive: true });
  add(g, new THREE.BoxGeometry(2.2, 2.4, 0.5), dark, [0, 2.2, -9.5], [0, 0, 0], { cast: true, receive: true });
  add(g, new THREE.BoxGeometry(0.4, 1.6, 0.4), dark, [-1.2, 1.6, -8.6]);
  add(g, new THREE.BoxGeometry(0.4, 1.6, 0.4), dark, [1.2, 1.6, -8.6]);
  const pl = new THREE.PointLight(0xa040ff, 16, 12, 1.6); pl.position.set(0, 3.2, -8); g.add(pl);
  updaters.push((_dt, t) => { pl.intensity = 12 + Math.sin(t * 4) * 4; });
}

export function buildGddArena(id, scene, quality, area = 0) {
  const c = CFG[id];
  const g = new THREE.Group(); scene.add(g);
  const updaters = [];
  const theme = area ? id + '2' : c.theme;
  const bd = attachBackdrop(scene, g, updaters, theme, quality);
  floorOf(g, id);
  const stone = stoneWallTexture('#3a2a26', '#1a100c');
  props(g, updaters, id, quality, stone);
  lights(g, c, quality);
  const stoneMat = std(0x3a2a26, { map: stone });
  let edges, vents, statues, altars, guards;
  if (c.interact === 'vault' || c.interact === 'swing') edges = edgeChains(g, updaters, stoneMat);
  if (c.interact === 'statue') statues = edgeStatues(g, updaters, stoneMat, stoneMat);
  if (c.interact === 'spirit') altars = edgeAltars(g, updaters, stoneMat);
  if (c.hazard === 'lava') vents = edgeVents(g, updaters, 'lava');
  if (c.hazard === 'shatter') guards = edgeGuardians(g, updaters, stoneMat, std(0x1a1018));
  return {
    group: g, id,
    update: (dt, t, cam) => updaters.forEach((u) => u(dt, t, cam)),
    cheer: () => {}, emberColor: bd.emberColor, bloodTint: 1,
    onEvent: (e) => {
      if (e.type === 'interact' && e.kind === 'vault' && edges) edges.swing(e.side);
      if (e.type === 'interact' && e.kind === 'swing' && edges) edges.swing(e.side);
      if (e.type === 'interact' && e.kind === 'spirit' && altars) altars.flare(e.side);
      if (e.type === 'hazard' && vents) vents.erupt(e.side);
      if (e.type === 'hazard' && guards) guards.shatter(e.side);
    },
    sync: (st) => { if (statues) statues.sync(st); if (guards) guards.sync?.(st); },
  };
}
