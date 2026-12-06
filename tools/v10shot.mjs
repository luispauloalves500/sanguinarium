// Capturas v0.10: Nymera e Varkhan (idle, especial, fúria, super, fatalidade).
import { launch, open, waitFor, toFinish } from './lib.mjs';
import fs from 'node:fs';
const OUT = process.env.OUT || '/workspace/sanguinarium-shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await launch();
const { page, logs } = await open(browser, { viewport: { width: 1280, height: 720 } });

async function start(p1, p2, arena = 'coliseu') {
  await page.evaluate(async ([p1, p2, arena]) => {
    await SANG.start({ p1, p2, arena, mode: 'treino', difficulty: 0 });
    SANG.app.ctrl[0] = null;
    SANG.app.ctrl[1] = null;
  }, [p1, p2, arena]);
  await waitFor(page, () => SANG.match && SANG.match.phase === 'fight', null, 60000);
}

async function prep(opts = {}) {
  await page.evaluate((o) => {
    const m = SANG.match;
    const a = m.fighters[0], b = m.fighters[1];
    a.x = o.ax ?? -1.15; b.x = o.bx ?? 1.25;
    a.y = 0; b.y = 0;
    a.facing = 1; b.facing = -1;
    a.state = 'idle'; b.state = 'idle';
    a.sf = 40; b.sf = 40;
    a.meter = 300; a.fury = 100;
    if (o.hideB) b.hidden = true;
    if (o.fury) { a.furyActive = 600; a.fury = 100; }
    if (SANG.app.hud && SANG.app.hud.show) SANG.app.hud.show(false);
  }, opts);
  await page.waitForTimeout(oWait(opts.settle ?? 500));
}

function oWait(ms) { return ms; }

async function freezeShot(name) {
  await page.evaluate(() => { SANG.app.timeScale = 0; });
  const path = `${OUT}/${name}`;
  await page.screenshot({ path, type: 'png' });
  await page.evaluate(() => { SANG.app.timeScale = 1; });
  console.log('shot', path);
  return path;
}

async function closeCam(lookY = 1.05, z = 3.5, x = 1.7) {
  await page.evaluate(([lookY, z, x]) => {
    const cam = SANG.app.view.cam;
    cam.pos.set(x, lookY + 0.1, z);
    cam.look.set(0.05, lookY, 0);
    cam.cine = { pos: cam.pos.clone(), look: cam.look.clone(), speed: 99 };
    cam.snap(); cam.camera.position.copy(cam.pos); cam.camera.lookAt(cam.look);
  }, [lookY, z, x]);
}

// --- Nymera close idle ---
await start('nymera', 'varkhan', 'templo');
await prep({ ax: 0, bx: 8, hideB: true });
await closeCam(1.0, 3.3, 1.55);
await page.waitForTimeout(200);
await freezeShot('v10-nymera-idle-close.png');

// lança de gelo
await start('nymera', 'pestilus', 'templo');
await prep({ ax: -1.6, bx: 2.0 });
await page.evaluate(() => { SANG.match.startMove(SANG.match.fighters[0], 'lanca_gelo'); });
await page.waitForTimeout(280);
await freezeShot('v10-nymera-lanca-gelo.png');

// fúria
await start('nymera', 'pestilus', 'templo');
await prep({ ax: -0.9, bx: 1.4, fury: true });
await page.waitForTimeout(400);
await freezeShot('v10-nymera-fury.png');

// super
await start('nymera', 'pestilus', 'templo');
await prep({ ax: -0.7, bx: 0.7 });
await page.evaluate(() => {
  const m = SANG.match; const f = m.fighters[0], o = m.fighters[1];
  m.startCine(f, o, f.ch.moves.inverno_eterno);
});
await page.waitForTimeout(1200);
await freezeShot('v10-nymera-super.png');

// fatalidade
await toFinish(page, 'nymera', 'pestilus', 'templo');
await page.evaluate(() => {
  const m = SANG.match; const f = m.fighters[0], o = m.fighters[1];
  const fat = f.ch.fatalities.find((x) => x.id === 'estilhacos_humanos');
  m.startFatality(f, o, fat);
});
await page.waitForTimeout(1600);
await freezeShot('v10-nymera-fatality.png');

// --- Varkhan close already have axe-idle; dual already have ---
await start('varkhan', 'lilith', 'coliseu');
await prep({ ax: 0, bx: 8, hideB: true });
await closeCam(1.1, 3.5, 1.7);
await page.waitForTimeout(200);
await freezeShot('v10-varkhan-idle-close.png');

// corrente
await start('varkhan', 'lilith', 'coliseu');
await prep({ ax: -1.4, bx: 1.6 });
await page.evaluate(() => { SANG.match.startMove(SANG.match.fighters[0], 'corrente'); });
await page.waitForTimeout(300);
await freezeShot('v10-varkhan-corrente.png');

// machado special
await start('varkhan', 'lilith', 'coliseu');
await prep({ ax: -1.3, bx: 1.5 });
await page.evaluate(() => { SANG.match.startMove(SANG.match.fighters[0], 'machado'); });
await page.waitForTimeout(260);
await freezeShot('v10-varkhan-machado.png');

// fúria
await start('varkhan', 'lilith', 'coliseu');
await prep({ ax: -0.9, bx: 1.4, fury: true });
await page.waitForTimeout(400);
await freezeShot('v10-varkhan-fury.png');

// super
await start('varkhan', 'lilith', 'coliseu');
await prep({ ax: -0.7, bx: 0.7 });
await page.evaluate(() => {
  const m = SANG.match; const f = m.fighters[0], o = m.fighters[1];
  m.startCine(f, o, f.ch.moves.execucao);
});
await page.waitForTimeout(1200);
await freezeShot('v10-varkhan-super.png');

// fatalidade
await toFinish(page, 'varkhan', 'lilith', 'coliseu');
await page.evaluate(() => {
  const m = SANG.match; const f = m.fighters[0], o = m.fighters[1];
  const fat = f.ch.fatalities.find((x) => x.id === 'execucao_real');
  m.startFatality(f, o, fat);
});
await page.waitForTimeout(1600);
await freezeShot('v10-varkhan-fatality.png');

console.log('logs', JSON.stringify(logs));
await browser.close();
