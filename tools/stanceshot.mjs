// Folha de posturas dos 12 lutadores. Uso: node tools/stanceshot.mjs
import { launch, open, waitFor } from './lib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const OUT = process.env.OUT || '/workspace/sanguinarium-shots';
const TMP = '/tmp/v09-stances';
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

const IDS = ['varkhan', 'lilith', 'kazuro', 'brakkor', 'nymera', 'pestilus', 'rx99', 'fenrakk', 'azrael', 'seraphis', 'dullahan', 'magnus'];
const NAMES = {
  varkhan: 'Varkhan', lilith: 'Lilith', kazuro: 'Kazuro', brakkor: 'Brakkor',
  nymera: 'Nymera', pestilus: 'Pestilus', rx99: 'RX-99', fenrakk: 'Fenrakk',
  azrael: 'Azrael', seraphis: 'Seraphis', dullahan: 'Dullahan', magnus: 'Magnus',
};

function stitch(items, out, cols = 4, captions = []) {
  const r = spawnSync('python3', ['-'], { input: `
from PIL import Image, ImageDraw, ImageFont
items = ${JSON.stringify(items)}
caps = ${JSON.stringify(captions)}
out = ${JSON.stringify(out)}
cols = ${cols}
ims = [Image.open(f).convert('RGB') for f in items]
w, h = ims[0].size
# recorte centrado no lutador (ligeiramente abaixo do centro)
cw, ch = int(w*0.46), int(h*0.80)
cx, cy = int(w*0.08), int(h*0.08)
ims = [im.crop((cx, cy, cx+cw, cy+ch)) for im in ims]
tw, th = ims[0].size
cap_h = 36
rows = (len(ims)+cols-1)//cols
sheet = Image.new('RGB', (tw*cols, (th+cap_h)*rows), (10, 8, 10))
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
except Exception:
    font = ImageFont.load_default()
for i,im in enumerate(ims):
    x, y = (i%cols)*tw, (i//cols)*(th+cap_h)
    sheet.paste(im, (x, y))
    label = caps[i] if i < len(caps) else ''
    draw.rectangle((x, y+th, x+tw, y+th+cap_h), fill=(16,10,12))
    draw.text((x+12, y+th+7), label, fill=(230,210,180), font=font)
sheet.save(out, quality=92)
print('wrote', out, sheet.size)
` });
  if (r.status) {
    process.stderr.write(r.stderr.toString());
    throw new Error('stitch failed');
  }
  process.stdout.write(r.stdout.toString());
}

async function snap(page, p1, kind) {
  await page.evaluate(async (id) => {
    await SANG.start({ p1: id, p2: 'lilith', arena: 'coliseu', mode: 'treino', difficulty: 0 });
    SANG.app.ctrl[0] = null;
    SANG.app.ctrl[1] = null;
  }, p1);
  await waitFor(page, () => SANG.match && SANG.match.phase === 'fight', null, 45000);
  await page.evaluate((kind) => {
    const m = SANG.match;
    const a = m.fighters[0], b = m.fighters[1];
    a.x = 0; b.x = 0; a.y = 0; b.y = 0;
    a.facing = 1; b.facing = -1;
    a.state = 'idle'; a.sf = 20; a.vx = 0; a.move = null;
    b.state = 'idle'; b.hidden = true;
    if (SANG.app && SANG.app.view && SANG.app.view.cam) {
      const h = a.ch.height || 1.9;
      const cam = SANG.view.cam;
      cam.pos.set(0.2, h * 0.62 + 0.2, 4.4);
      cam.look.set(0, h * 0.52, 0);
      cam.cine = { pos: cam.pos.clone(), look: cam.look.clone(), speed: 99 };
      cam.snap();
      cam.camera.position.copy(cam.pos);
      cam.camera.lookAt(cam.look);
    }
    if (SANG.app && SANG.app.hud && SANG.app.hud.show) SANG.app.hud.show(false);
    if (kind === 'walk') {
      a.state = 'walk'; a.vx = a.ch.walkF;
    }
    if (kind === 'intro') {
      // força a pose de intro no animador mesmo em fight
      const v = SANG.view && SANG.view.views && SANG.view.views[0];
      if (v && v.anim) v.anim.override = v.anim.target(a, { phase: 'intro', pf: 28 }, 0);
    }
  }, kind);
  // deixa o blend assentar
  await page.waitForTimeout(kind === 'walk' ? 700 : 500);
  if (kind === 'walk') {
    await page.evaluate(() => { SANG.app.timeScale = 0; });
  } else {
    await page.evaluate(() => { SANG.app.timeScale = 0; });
  }
  const file = path.join(TMP, `${p1}-${kind}.png`);
  await page.screenshot({ path: file, type: 'png' });
  await page.evaluate(() => { SANG.app.timeScale = 1; });
  return file;
}

const kind = process.argv[2] || 'idle';
const browser = await launch();
const { page } = await open(browser, { viewport: { width: 1280, height: 720 } });
const files = [];
const caps = [];
for (const id of IDS) {
  process.stdout.write(`shot ${id} ${kind}\n`);
  files.push(await snap(page, id, kind));
  caps.push(NAMES[id]);
}
const out = path.join(OUT, `v09-stances-${kind}.png`);
stitch(files, out, 4, caps);
await browser.close();
