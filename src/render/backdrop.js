// Painéis 2D procedurais em camadas com parallax, para arenas 2.5D.
// Texturas geradas uma vez e reaproveitadas. Sem assets de terceiros.
import * as THREE from 'three';

const CACHE = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d') };
}

function tex(key, w, h, draw) {
  if (CACHE.has(key)) return CACHE.get(key);
  const { c, g } = makeCanvas(w, h);
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  CACHE.set(key, t);
  return t;
}

function grad(g, x0, y0, x1, y1, stops) {
  const grd = g.createLinearGradient(x0, y0, x1, y1);
  for (const [p, c] of stops) grd.addColorStop(p, c);
  return grd;
}

function noiseDots(g, w, h, n, colors, r0, r1, a = 0.3) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = a * Math.random();
    g.fillStyle = colors[(Math.random() * colors.length) | 0];
    g.beginPath();
    g.arc(Math.random() * w, Math.random() * h, r0 + Math.random() * (r1 - r0), 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

function sil(g, pts, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fill();
}

function windowArch(g, x, y, w, h, color) {
  g.save();
  g.translate(x, y);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-w / 2, h);
  g.lineTo(-w / 2, h * 0.35);
  g.quadraticCurveTo(-w / 2, 0, 0, 0);
  g.quadraticCurveTo(w / 2, 0, w / 2, h * 0.35);
  g.lineTo(w / 2, h);
  g.closePath();
  g.fill();
  g.restore();
}

/* -------------------- painters -------------------- */
function paintSkyColiseu(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#1a0508'], [0.45, '#4a0a0c'], [0.75, '#7a1a10'], [1, '#2a0a08']]);
  g.fillRect(0, 0, w, h);
  // lua de sangue
  const mx = w * 0.22, my = h * 0.22, R = h * 0.16;
  g.fillStyle = '#c01810';
  g.beginPath(); g.arc(mx, my, R, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.35; g.fillStyle = '#ff4020';
  g.beginPath(); g.arc(mx, my, R * 1.7, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
  noiseDots(g, w, h * 0.6, 80, ['#ff8060', '#ffc0a0'], 0.6, 1.4, 0.5);
}

function paintStands(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#00000000'], [0.15, '#1a0a0a'], [1, '#140808']]);
  // degraus
  for (let r = 0; r < 6; r++) {
    const y = h * 0.18 + r * (h * 0.13);
    g.fillStyle = r % 2 ? '#2a1412' : '#22100e';
    g.fillRect(0, y, w, h * 0.14);
    g.fillStyle = '#140808';
    g.fillRect(0, y + h * 0.12, w, 3);
  }
  // colunas
  for (const x of [w * 0.08, w * 0.3, w * 0.5, w * 0.7, w * 0.92]) {
    g.fillStyle = '#3a2420';
    g.fillRect(x - 10, h * 0.1, 20, h * 0.9);
  }
  // multidão: silhuetas + olhos
  for (let i = 0; i < 180; i++) {
    const row = i % 6;
    const x = ((i * 73) % (w - 20)) + 10;
    const y = h * 0.22 + row * (h * 0.12);
    g.fillStyle = '#0a0404';
    g.fillRect(x, y, 8, 16);
    if (i % 2 === 0) {
      g.fillStyle = '#ff2a10';
      g.globalAlpha = 0.85;
      g.fillRect(x + 1, y + 2, 2, 1.5);
      g.fillRect(x + 5, y + 2, 2, 1.5);
      g.globalAlpha = 1;
    }
  }
  // bandeiras
  g.fillStyle = '#6a0c0c';
  for (const x of [w * 0.2, w * 0.5, w * 0.8]) {
    g.fillRect(x, h * 0.05, 4, h * 0.35);
    g.beginPath(); g.moveTo(x + 4, h * 0.08); g.lineTo(x + 40, h * 0.14); g.lineTo(x + 4, h * 0.2); g.fill();
  }
}

function paintSkyFosso(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#100206'], [0.5, '#3a0808'], [1, '#8a2008']]);
  g.fillRect(0, 0, w, h);
  noiseDots(g, w, h, 200, ['#ff4010', '#ff8030'], 1, 8, 0.25);
  // paredes de pedra escuras
  g.fillStyle = '#1a0808';
  g.fillRect(0, h * 0.35, w, h * 0.65);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#241010' : '#1c0a0a';
    g.fillRect(i * (w / 8), h * 0.35, w / 8 - 4, h * 0.65);
  }
  // cascatas de lava
  for (const x of [w * 0.15, w * 0.45, w * 0.7, w * 0.88]) {
    g.fillStyle = grad(g, 0, h * 0.3, 0, h, [[0, '#ffb030'], [0.5, '#ff4010'], [1, '#8a1000']]);
    g.fillRect(x, h * 0.28, 18, h * 0.72);
  }
}

function paintSkyCatedral(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#070510'], [0.55, '#12081c'], [1, '#1a1020']]);
  g.fillRect(0, 0, w, h);
  noiseDots(g, w, h * 0.55, 90, ['#c8b8ff', '#ffffff'], 0.5, 1.2, 0.6);
  // nave / arco
  g.fillStyle = '#161018';
  g.fillRect(0, h * 0.28, w, h * 0.72);
  // nervuras
  g.strokeStyle = '#0a080c'; g.lineWidth = 8;
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * (w / 6);
    g.beginPath(); g.moveTo(x, h * 0.28); g.quadraticCurveTo(x, h * 0.1, x, h); g.stroke();
  }
  const colors = ['#c03030', '#2040a0', '#d0a020', '#308050', '#8020a0'];
  for (let i = 0; i < 5; i++) {
    const x = w * (0.12 + i * 0.19);
    windowArch(g, x, h * 0.32, 70, 160, colors[i]);
    g.strokeStyle = '#1a1520'; g.lineWidth = 6;
    g.beginPath();
    g.moveTo(x - 35, h * 0.32 + 160);
    g.lineTo(x - 35, h * 0.32 + 55);
    g.quadraticCurveTo(x - 35, h * 0.32, x, h * 0.32);
    g.quadraticCurveTo(x + 35, h * 0.32, x + 35, h * 0.32 + 55);
    g.lineTo(x + 35, h * 0.32 + 160);
    g.stroke();
  }
}

function paintCripta(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#050308'], [1, '#120c18']]);
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#16121c';
  g.fillRect(0, h * 0.25, w, h * 0.75);
  for (let col = 0; col < 9; col++) {
    const x = col * (w / 9);
    g.fillStyle = '#1c1824';
    g.fillRect(x + 8, h * 0.3, w / 9 - 16, h * 0.55);
    // nichos
    g.fillStyle = '#0a0810';
    g.fillRect(x + 18, h * 0.4, w / 9 - 36, 50);
    g.fillStyle = '#c9bc9c';
    g.beginPath(); g.arc(x + w / 18, h * 0.46, 8, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#0c0a10';
  g.fillRect(0, h * 0.2, w, 16);
}

function paintTemplo(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#0a0610'], [0.4, '#3a1020'], [0.7, '#6a1c18'], [1, '#2a1410']]);
  g.fillRect(0, 0, w, h);
  // lua vermelha
  g.fillStyle = '#e03020';
  g.beginPath(); g.arc(w * 0.78, h * 0.2, 50, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.3; g.beginPath(); g.arc(w * 0.78, h * 0.2, 90, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  // telhados e torii
  g.fillStyle = '#1a0a0c';
  sil(g, [0, h, 0, h * 0.55, w * 0.2, h * 0.4, w * 0.4, h * 0.55, w * 0.4, h], '#1a0a0c');
  sil(g, [w * 0.55, h, w * 0.55, h * 0.5, w * 0.8, h * 0.32, w, h * 0.5, w, h], '#140808');
  // torii
  g.fillStyle = '#8a1a14';
  g.fillRect(w * 0.38, h * 0.35, 14, h * 0.5);
  g.fillRect(w * 0.58, h * 0.35, 14, h * 0.5);
  g.fillRect(w * 0.34, h * 0.33, w * 0.28, 12);
  g.fillRect(w * 0.36, h * 0.42, w * 0.24, 8);
}

function paintCemiterio(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#07060c'], [0.55, '#12101a'], [1, '#1a1620']]);
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#c8d0e8';
  g.beginPath(); g.arc(w * 0.7, h * 0.18, 40, 0, Math.PI * 2); g.fill();
  // túmulos
  for (let i = 0; i < 14; i++) {
    const x = 20 + i * (w / 14), y = h * (0.55 + (i % 3) * 0.1);
    g.fillStyle = '#2a2830';
    g.fillRect(x, y, 18, 40);
    g.fillRect(x - 4, y, 26, 8);
  }
  // árvores retorcidas
  g.strokeStyle = '#0c0a10'; g.lineWidth = 6;
  for (const x of [w * 0.1, w * 0.35, w * 0.9]) {
    g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + 20, h * 0.6, x - 10, h * 0.35); g.stroke();
  }
  g.fillStyle = 'rgba(80,90,120,0.25)';
  g.fillRect(0, h * 0.6, w, h * 0.4);
}

function paintForja(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#1a0a06'], [0.5, '#4a1408'], [1, '#c04010']]);
  g.fillRect(0, 0, w, h);
  noiseDots(g, w, h, 250, ['#ff8030', '#ffc060'], 1, 6, 0.3);
  // fornalhas
  for (let i = 0; i < 4; i++) {
    const x = w * (0.12 + i * 0.24);
    g.fillStyle = '#1a0c0a';
    g.fillRect(x - 50, h * 0.35, 100, h * 0.65);
    g.fillStyle = grad(g, 0, h * 0.4, 0, h * 0.9, [[0, '#ffc040'], [1, '#ff2000']]);
    g.beginPath(); g.arc(x, h * 0.7, 36, Math.PI, 0); g.fill();
    g.fillRect(x - 36, h * 0.7, 72, h * 0.15);
  }
  // correntes
  g.strokeStyle = '#3a2a20'; g.lineWidth = 3;
  for (const x of [w * 0.2, w * 0.5, w * 0.8]) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.45); g.stroke();
  }
}

function paintCoracao(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#2a0804'], [1, '#ff4a10']]);
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#1a0806';
  g.fillRect(0, h * 0.3, w, h * 0.7);
  // cadinho
  g.fillStyle = '#ff6010';
  g.beginPath(); g.ellipse(w / 2, h * 0.85, w * 0.42, h * 0.18, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffd040';
  g.beginPath(); g.ellipse(w / 2, h * 0.82, w * 0.28, h * 0.1, 0, 0, Math.PI * 2); g.fill();
}

const THEMES = {
  coliseu: {
    bg: 0x1a0505, fog: 0x2a0806, fogNear: 18, fogFar: 52, ember: 0xff6a20,
    layers: [
      { key: 'sky-coliseu', tw: 1024, th: 512, draw: paintSkyColiseu, width: 48, height: 22, y: 9, z: -28, k: 0.04 },
      { key: 'stands-coliseu', tw: 1024, th: 512, draw: paintStands, width: 42, height: 16, y: 6.2, z: -16, k: 0.12, transparent: false },
    ],
  },
  fosso: {
    bg: 0x100206, fog: 0x3a0808, fogNear: 14, fogFar: 40, ember: 0xff4a10,
    layers: [
      { key: 'sky-fosso', tw: 1024, th: 512, draw: paintSkyFosso, width: 44, height: 20, y: 8, z: -20, k: 0.06 },
    ],
  },
  catedral: {
    bg: 0x07050c, fog: 0x120a1e, fogNear: 16, fogFar: 44, ember: 0x8060ff,
    layers: [
      { key: 'sky-catedral', tw: 1024, th: 512, draw: paintSkyCatedral, width: 46, height: 20, y: 8.5, z: -22, k: 0.05 },
    ],
  },
  cripta: {
    bg: 0x050308, fog: 0x0c0810, fogNear: 10, fogFar: 32, ember: 0x6040a0,
    layers: [
      { key: 'sky-cripta', tw: 1024, th: 512, draw: paintCripta, width: 40, height: 16, y: 6.5, z: -16, k: 0.04 },
    ],
  },
  templo: {
    bg: 0x0b0610, fog: 0x1a0a10, fogNear: 16, fogFar: 44, ember: 0xff4030,
    layers: [
      { key: 'sky-templo', tw: 1024, th: 512, draw: paintTemplo, width: 46, height: 20, y: 8.2, z: -22, k: 0.06 },
    ],
  },
  cemiterio: {
    bg: 0x07060c, fog: 0x12101a, fogNear: 14, fogFar: 38, ember: 0xa0b0e0,
    layers: [
      { key: 'sky-cemiterio', tw: 1024, th: 512, draw: paintCemiterio, width: 46, height: 18, y: 7.5, z: -20, k: 0.07 },
    ],
  },
  forja: {
    bg: 0x1a0a06, fog: 0x4a1408, fogNear: 14, fogFar: 40, ember: 0xff6020,
    layers: [
      { key: 'sky-forja', tw: 1024, th: 512, draw: paintForja, width: 46, height: 20, y: 8, z: -22, k: 0.05 },
    ],
  },
  coracao: {
    bg: 0x2a0804, fog: 0x6a1408, fogNear: 12, fogFar: 34, ember: 0xff4010,
    layers: [
      { key: 'sky-coracao', tw: 1024, th: 512, draw: paintCoracao, width: 42, height: 18, y: 7, z: -18, k: 0.05 },
    ],
  },
};

export function attachBackdrop(scene, group, updaters, theme, quality) {
  const T = THEMES[theme] || THEMES.coliseu;
  scene.background = new THREE.Color(T.bg);
  scene.fog = new THREE.Fog(T.fog, T.fogNear, quality === 'baixa' ? T.fogFar * 0.75 : T.fogFar);
  const low = quality === 'baixa';
  const items = [];
  for (const L of T.layers) {
    if (low && L.skipLow) continue;
    const tw = low ? Math.min(L.tw, 512) : L.tw;
    const th = low ? Math.min(L.th, 256) : L.th;
    const key = low ? L.key + '-low' : L.key;
    const map = tex(key, tw, th, L.draw);
    const mat = new THREE.MeshBasicMaterial({
      map, color: 0xffffff, transparent: !!L.transparent,
      depthWrite: !L.transparent, fog: L.fog !== false, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(L.width, L.height), mat);
    mesh.position.set(0, L.y, L.z);
    mesh.frustumCulled = false;
    group.add(mesh);
    items.push({ mesh, k: L.k || 0, x0: 0 });
  }
  updaters.push((dt, t, cam) => {
    const cx = cam && cam.pos ? cam.pos.x : (cam && cam.camera ? cam.camera.position.x : 0);
    for (const it of items) it.mesh.position.x = it.x0 - cx * it.k;
  });
  return { emberColor: T.ember, fog: T.fog, bg: T.bg };
}

export function themeOf(id, area) {
  if (id === 'catedral') return area ? 'cripta' : 'catedral';
  if (id === 'templo') return area ? 'cemiterio' : 'templo';
  if (id === 'forja') return area ? 'coracao' : 'forja';
  if (id === 'coliseu') return area ? 'fosso' : 'coliseu';
  return id;
}
