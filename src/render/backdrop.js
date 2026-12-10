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


function paintManicomio(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#0c0c10'], [0.5, '#1a1a22'], [1, '#2a2430']]);
  g.fillRect(0, 0, w, h);
  // corredor de celas
  for (let i = 0; i < 7; i++) {
    const x = i * (w / 7);
    g.fillStyle = i % 2 ? '#16141c' : '#121018';
    g.fillRect(x, h * 0.28, w / 7 - 6, h * 0.72);
    g.fillStyle = '#0a0a0e';
    g.fillRect(x + 16, h * 0.38, w / 7 - 38, h * 0.4);
    g.strokeStyle = '#3a3a48'; g.lineWidth = 3;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + 20 + k * 10, h * 0.38); g.lineTo(x + 20 + k * 10, h * 0.78); g.stroke(); }
  }
  g.fillStyle = '#201018';
  g.fillRect(0, h * 0.22, w, 18);
}

function paintNavio(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#0a1020'], [0.45, '#1a2038'], [0.7, '#3a2030'], [1, '#1a1018']]);
  g.fillRect(0, 0, w, h);
  // lua e tempestade
  g.fillStyle = '#d8d0c0'; g.beginPath(); g.arc(w * 0.8, h * 0.18, 36, 0, Math.PI * 2); g.fill();
  noiseDots(g, w, h * 0.5, 40, ['#ffffff'], 0.5, 1, 0.4);
  // mar
  g.fillStyle = '#0a1528';
  g.fillRect(0, h * 0.62, w, h * 0.38);
  g.fillStyle = '#1a3048';
  for (let i = 0; i < 8; i++) {
    g.beginPath(); g.moveTo(0, h * 0.62 + i * 12); g.quadraticCurveTo(w / 2, h * 0.58 + i * 12, w, h * 0.64 + i * 12); g.strokeStyle = '#2a4868'; g.lineWidth = 3; g.stroke();
  }
  // casco / velas
  g.fillStyle = '#2a1a14';
  g.fillRect(0, h * 0.45, w, h * 0.18);
  g.fillStyle = '#c8bca8';
  sil(g, [w * 0.3, h * 0.5, w * 0.45, h * 0.12, w * 0.48, h * 0.5], '#c8bca8');
  sil(g, [w * 0.52, h * 0.5, w * 0.7, h * 0.18, w * 0.72, h * 0.5], '#b0a490');
}

function paintLab(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#061018'], [1, '#0c1c24']]);
  g.fillRect(0, 0, w, h);
  // painéis e tubos
  for (let i = 0; i < 5; i++) {
    const x = 30 + i * (w / 5);
    g.fillStyle = '#152830';
    g.fillRect(x, h * 0.3, 90, h * 0.55);
    g.fillStyle = i % 2 ? '#30e0ff' : '#80ff40';
    g.globalAlpha = 0.35;
    g.fillRect(x + 10, h * 0.38, 70, 50);
    g.globalAlpha = 1;
  }
  g.strokeStyle = '#3a6070'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(0, h * 0.22); g.lineTo(w, h * 0.22); g.stroke();
  g.fillStyle = '#082028';
  g.fillRect(0, h * 0.85, w, h * 0.15);
}

function paintGelido(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#0a1420'], [0.5, '#1a3048'], [1, '#c8e0f0']]);
  g.fillRect(0, 0, w, h);
  // lua fria
  g.fillStyle = '#e8f0ff'; g.beginPath(); g.arc(w * 0.78, h * 0.18, 44, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.25; g.beginPath(); g.arc(w * 0.78, h * 0.18, 80, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  // túmulos e pinheiros
  for (let i = 0; i < 12; i++) {
    const x = 20 + i * (w / 12);
    g.fillStyle = '#c8d8e8';
    g.fillRect(x, h * 0.62, 16, 36);
    g.fillRect(x - 3, h * 0.6, 22, 8);
  }
  for (const x of [w * 0.1, w * 0.35, w * 0.9]) {
    g.fillStyle = '#0e2230';
    g.beginPath(); g.moveTo(x, h * 0.35); g.lineTo(x + 28, h * 0.8); g.lineTo(x - 28, h * 0.8); g.fill();
  }
  g.fillStyle = 'rgba(220,235,255,0.35)';
  g.fillRect(0, h * 0.7, w, h * 0.3);
}

function paintTumba(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#1a1008'], [0.5, '#3a2410'], [1, '#c8a050']]);
  g.fillRect(0, 0, w, h);
  // colunas e uraeus
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * (w / 6);
    g.fillStyle = '#8a6a30';
    g.fillRect(x, h * 0.3, 28, h * 0.7);
    g.fillStyle = '#c8a048';
    g.fillRect(x - 6, h * 0.28, 40, 16);
  }
  g.fillStyle = '#5a4018';
  g.fillRect(0, h * 0.2, w, 20);
  // olho / disco
  g.fillStyle = '#e8c060';
  g.beginPath(); g.arc(w / 2, h * 0.18, 28, 0, Math.PI * 2); g.fill();
}

function paintFloresta(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#2a1020'], [0.4, '#6a2030'], [0.72, '#8a3040'], [1, '#5a2830']]);
  g.fillRect(0, 0, w, h);
  // árvores em silhueta, mas o chão pintado é claro o bastante para ler o piso
  for (let i = 0; i < 16; i++) {
    const x = i * (w / 16) + (i % 2) * 10;
    g.fillStyle = '#1a0c10';
    g.fillRect(x + 18, h * 0.42, 10, h * 0.38);
    g.fillStyle = '#241014';
    g.beginPath(); g.ellipse(x + 23, h * 0.36, 30, 48, 0, 0, Math.PI * 2); g.fill();
  }
  // v0.12.1: a lua estava no topo da textura e saía cortada pelo quadro/HUD.
  // Desce para a faixa de céu visível, entre as copas, desenhada por cima das silhuetas.
  g.globalAlpha = 0.32; g.fillStyle = '#ff6060';
  g.beginPath(); g.arc(w * 0.70, h * 0.58, 78, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
  g.fillStyle = '#e83838';
  g.beginPath(); g.arc(w * 0.70, h * 0.58, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(140,70,60,0.28)';
  g.fillRect(0, h * 0.78, w, h * 0.22);
}

function paintCastelo(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#08060c'], [0.5, '#1a1420'], [1, '#2a2030']]);
  g.fillRect(0, 0, w, h);
  noiseDots(g, w, h * 0.4, 70, ['#e8e0ff'], 0.5, 1.1, 0.5);
  // torres
  g.fillStyle = '#1a1620';
  g.fillRect(0, h * 0.28, w, h * 0.72);
  for (const x of [w * 0.12, w * 0.5, w * 0.85]) {
    g.fillStyle = '#221c2a';
    g.fillRect(x - 40, h * 0.15, 80, h * 0.85);
    g.fillStyle = '#0c0a10';
    for (let i = 0; i < 4; i++) g.fillRect(x - 24, h * 0.25 + i * 40, 16, 22);
  }
  g.fillStyle = '#c8a048';
  g.fillRect(w * 0.48, h * 0.55, 40, 70);
}

function paintTrono(g, w, h) {
  g.fillStyle = grad(g, 0, 0, 0, h, [[0, '#100018'], [0.5, '#2a0830'], [1, '#4a1048']]);
  g.fillRect(0, 0, w, h);
  // fenda
  g.fillStyle = grad(g, w * 0.4, 0, w * 0.6, 0, [[0, '#0000'], [0.5, '#ff40c0'], [1, '#0000']]);
  g.fillRect(w * 0.42, 0, w * 0.16, h);
  g.fillStyle = '#1a0a20';
  g.fillRect(0, h * 0.35, w * 0.4, h * 0.65);
  g.fillRect(w * 0.6, h * 0.35, w * 0.4, h * 0.65);
  // trono
  g.fillStyle = '#3a2048';
  g.fillRect(w / 2 - 50, h * 0.45, 100, h * 0.4);
  g.fillStyle = '#a040ff';
  g.globalAlpha = 0.5;
  g.beginPath(); g.arc(w / 2, h * 0.42, 24, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 1;
}


export const THEMES = {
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
  manicomio: { bg: 0x0c0c10, fog: 0x1a1a22, fogNear: 14, fogFar: 38, ember: 0xa0a0c0,
    layers: [{ key: 'sky-manicomio', tw: 1024, th: 512, draw: paintManicomio, width: 46, height: 18, y: 7.5, z: -20, k: 0.05 }] },
  manicomio2: { bg: 0x0a0a0e, fog: 0x100c14, fogNear: 12, fogFar: 32, ember: 0x8060a0,
    layers: [{ key: 'sky-manicomio', tw: 1024, th: 512, draw: paintManicomio, width: 46, height: 16, y: 6.5, z: -18, k: 0.04 }] },
  navio: { bg: 0x0a1020, fog: 0x1a2038, fogNear: 14, fogFar: 40, ember: 0x80a0c0,
    layers: [{ key: 'sky-navio', tw: 1024, th: 512, draw: paintNavio, width: 48, height: 20, y: 8, z: -22, k: 0.07 }] },
  navio2: { bg: 0x080c14, fog: 0x101820, fogNear: 12, fogFar: 34, ember: 0x406080,
    layers: [{ key: 'sky-navio', tw: 1024, th: 512, draw: paintNavio, width: 46, height: 18, y: 7, z: -18, k: 0.05 }] },
  laboratorio: { bg: 0x061018, fog: 0x0c1c24, fogNear: 14, fogFar: 40, ember: 0x30e0ff,
    layers: [{ key: 'sky-lab', tw: 1024, th: 512, draw: paintLab, width: 46, height: 18, y: 7.5, z: -20, k: 0.05 }] },
  laboratorio2: { bg: 0x040c10, fog: 0x082028, fogNear: 12, fogFar: 32, ember: 0x80ff40,
    layers: [{ key: 'sky-lab', tw: 1024, th: 512, draw: paintLab, width: 44, height: 16, y: 6.5, z: -18, k: 0.04 }] },
  cemiterio_congelado: { bg: 0x0a1420, fog: 0x8ab0c8, fogNear: 14, fogFar: 40, ember: 0xc8e0ff,
    layers: [{ key: 'sky-gelido', tw: 1024, th: 512, draw: paintGelido, width: 48, height: 20, y: 8, z: -22, k: 0.06 }] },
  cemiterio_congelado2: { bg: 0x081018, fog: 0x4a6880, fogNear: 12, fogFar: 32, ember: 0xa0c0e0,
    layers: [{ key: 'sky-gelido', tw: 1024, th: 512, draw: paintGelido, width: 44, height: 16, y: 6.5, z: -18, k: 0.04 }] },
  tumba: { bg: 0x1a1008, fog: 0x3a2410, fogNear: 14, fogFar: 40, ember: 0xe8c060,
    layers: [{ key: 'sky-tumba', tw: 1024, th: 512, draw: paintTumba, width: 46, height: 20, y: 8, z: -22, k: 0.05 }] },
  tumba2: { bg: 0x120c06, fog: 0x2a1a0c, fogNear: 12, fogFar: 32, ember: 0xc8a040,
    layers: [{ key: 'sky-tumba', tw: 1024, th: 512, draw: paintTumba, width: 44, height: 16, y: 6.5, z: -18, k: 0.04 }] },
  floresta: { bg: 0x3a1824, fog: 0x6a3040, fogNear: 22, fogFar: 60, ember: 0xff6070,
    layers: [{ key: 'sky-floresta', tw: 1024, th: 512, draw: paintFloresta, width: 48, height: 20, y: 8, z: -20, k: 0.08 }] },
  floresta2: { bg: 0x080410, fog: 0x1a0610, fogNear: 10, fogFar: 30, ember: 0xc02030,
    layers: [{ key: 'sky-floresta', tw: 1024, th: 512, draw: paintFloresta, width: 46, height: 16, y: 6.5, z: -16, k: 0.06 }] },
  castelo: { bg: 0x08060c, fog: 0x1a1420, fogNear: 14, fogFar: 40, ember: 0xc8a048,
    layers: [{ key: 'sky-castelo', tw: 1024, th: 512, draw: paintCastelo, width: 46, height: 20, y: 8, z: -22, k: 0.05 }] },
  castelo2: { bg: 0x06040a, fog: 0x120e18, fogNear: 12, fogFar: 32, ember: 0xa08040,
    layers: [{ key: 'sky-castelo', tw: 1024, th: 512, draw: paintCastelo, width: 44, height: 16, y: 6.5, z: -18, k: 0.04 }] },
  trono: { bg: 0x100018, fog: 0x2a0830, fogNear: 14, fogFar: 38, ember: 0xa040ff,
    layers: [{ key: 'sky-trono', tw: 1024, th: 512, draw: paintTrono, width: 46, height: 20, y: 8, z: -22, k: 0.05 }] },
  trono2: { bg: 0x0c0014, fog: 0x1a0420, fogNear: 12, fogFar: 30, ember: 0xff40c0,
    layers: [{ key: 'sky-trono', tw: 1024, th: 512, draw: paintTrono, width: 44, height: 16, y: 6.5, z: -18, k: 0.04 }] },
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
  if (area) return id + '2';
  return id;
}
