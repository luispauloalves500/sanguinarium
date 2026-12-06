// Capturas v0.11: treino com hitboxes, HUD de combate, estatísticas finais.
import { launch, open, waitFor } from './lib.mjs';
import fs from 'node:fs';
const OUT = process.env.OUT || '/workspace/sanguinarium-shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await launch();
const { page, logs } = await open(browser, { viewport: { width: 1280, height: 720 } });

async function start(p1, p2, arena = 'coliseu', mode = 'training') {
  await page.evaluate(async ([p1, p2, arena, mode]) => {
    await SANG.start({ p1, p2, arena, mode, difficulty: 0 });
    SANG.app.ctrl[0] = null;
    SANG.app.ctrl[1] = null;
  }, [p1, p2, arena, mode]);
  await waitFor(page, () => SANG.match && SANG.match.phase === 'fight', null, 60000);
}

async function settle(ms = 400) {
  await page.waitForTimeout(ms);
}

async function freezeShot(name) {
  await page.evaluate(() => { SANG.app.timeScale = 0; });
  await page.waitForTimeout(80);
  const path = `${OUT}/${name}`;
  await page.screenshot({ path, type: 'png' });
  await page.evaluate(() => { SANG.app.timeScale = 1; });
  console.log('shot', path);
  return path;
}

const skipTrain = fs.existsSync(`${OUT}/v11-treino-hitboxes.png`) && fs.existsSync(`${OUT}/v11-treino-hud.png`);
if (!skipTrain) {
// 1) Treino com hurtboxes/hitboxes e painel de HUD
await start('nymera', 'varkhan', 'templo', 'training');
await page.evaluate(() => {
  const m = SANG.match;
  const a = m.fighters[0], b = m.fighters[1];
  a.x = -1.15; b.x = 1.05; a.y = 0; b.y = 0; a.facing = 1; b.facing = -1;
  a.state = 'idle'; b.state = 'idle';
  a.meter = 300; a.fury = 80;
  if (SANG.app.training) {
    SANG.app.training.showBoxes = true;
    SANG.app.training.dummy = 'idle';
  }
  SANG.debug.setBoxes(true);
  if (SANG.app.hud) SANG.app.hud.show(true);
});
await settle(300);
await page.evaluate(() => { SANG.match.startMove(SANG.match.fighters[0], 'lanca_gelo'); });
await settle(280);
await freezeShot('v11-treino-hitboxes.png');

// 2) Treino após combo (frame data, dano, histórico)
await start('varkhan', 'lilith', 'coliseu', 'training');
await page.evaluate(() => {
  const m = SANG.match;
  const a = m.fighters[0], b = m.fighters[1];
  a.x = -0.9; b.x = 0.55; a.facing = 1; b.facing = -1;
  SANG.debug.setBoxes(true);
  if (SANG.app.training) SANG.app.training.showBoxes = true;
});
await settle(200);
await page.evaluate(() => { SANG.match.startMove(SANG.match.fighters[0], 'lp'); });
await settle(180);
await page.evaluate(() => {
  const m = SANG.match, a = m.fighters[0];
  if (a.state === 'attack') m.startMove(a, 'lp2');
  else m.startMove(a, 'lp2');
});
await settle(200);
await page.evaluate(() => {
  const m = SANG.match, a = m.fighters[0];
  m.startMove(a, 'hp');
});
await settle(260);
await freezeShot('v11-treino-hud.png');
}

// 3) HUD de combate no meio de um combo (contador, barras, dano recente)
await start('varkhan', 'pestilus', 'catedral', 'versus');
await page.evaluate(() => {
  SANG.app.ctrl[0] = null; SANG.app.ctrl[1] = null;
  const m = SANG.match;
  m.fighters[0].x = -0.85; m.fighters[1].x = 0.5;
  m.fighters[0].meter = 200; m.fighters[0].fury = 70;
  if (SANG.app.hud) SANG.app.hud.show(true);
  SANG.debug.setBoxes(false);
});
await settle(250);
await page.evaluate(() => { SANG.match.startMove(SANG.match.fighters[0], 'lp'); });
await settle(200);
await page.evaluate(() => {
  const a = SANG.match.fighters[0];
  if (a.ch.moves.lp2) SANG.match.startMove(a, 'lp2');
});
await settle(200);
await page.evaluate(() => { SANG.match.startMove(SANG.match.fighters[0], 'hp'); });
await settle(240);
await freezeShot('v11-hud-combate.png');

// 4) Feedback de defesa perfeita / contra (força o evento visual se o golpe foi bloqueado)
await start('kazuro', 'brakkor', 'coliseu', 'versus');
await page.evaluate(() => {
  SANG.app.ctrl[0] = null; SANG.app.ctrl[1] = null;
  const m = SANG.match;
  const a = m.fighters[0], b = m.fighters[1];
  a.x = -0.9; b.x = 0.55; a.facing = 1; b.facing = -1;
  b.blocking = true; b.blockStart = m.frame;
  if (SANG.app.hud) SANG.app.hud.show(true);
});
await settle(120);
await page.evaluate(() => { SANG.match.startMove(SANG.match.fighters[0], 'lp'); });
await settle(200);
await page.evaluate(() => {
  if (SANG.app.hud) {
    SANG.app.hud.feedback(1, 'DEFESA PERFEITA', 'perfect', 80);
    SANG.app.hud.feedback(0, 'PUNIÇÃO', 'punish', 80);
  }
});
await settle(80);
await freezeShot('v11-hud-feedback.png');

// 5) Estatísticas detalhadas ao terminar a partida
await start('nymera', 'varkhan', 'templo', 'versus');
await page.evaluate(() => {
  const m = SANG.match;
  const a = m.fighters[0], b = m.fighters[1];
  a.stats = { ...(a.stats || {}), hits: 18, maxCombo: 6, dmg: 420, blocks: 7, perfects: 2, counters: 3, punishes: 2, breakers: 1, specials: 4, maxComboTaken: 3 };
  b.stats = { ...(b.stats || {}), hits: 11, maxCombo: 4, dmg: 280, blocks: 9, perfects: 1, counters: 1, punishes: 1, breakers: 0, specials: 2, maxComboTaken: 6 };
  m.result = { winner: 0, fatality: null, fatalityName: '' };
  m.phase = 'matchEnd';
  m.pf = 300;
  SANG.app.showResults();
});
await settle(400);
await freezeShot('v11-resultado.png');

// 6) Luta com os dois modelos GLB (Nymera x Varkhan), HUD visível
await start('nymera', 'varkhan', 'coliseu', 'versus');
await page.evaluate(() => {
  const m = SANG.match;
  m.fighters[0].x = -1.1; m.fighters[1].x = 1.1;
  m.fighters[0].meter = 240; m.fighters[0].fury = 90;
  m.fighters[1].meter = 180; m.fighters[1].fury = 55;
  if (SANG.app.hud) SANG.app.hud.show(true);
});
await settle(500);
await freezeShot('v11-luta-glb.png');

console.log('logs', JSON.stringify(logs));
await browser.close();
