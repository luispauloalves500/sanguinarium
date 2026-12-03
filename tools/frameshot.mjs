// Contact sheets of move frame sequences. node tools/frameshot.mjs before|after [id]
import { launch, open, waitFor } from './lib.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const tag = process.argv[2] || 'after';
const OUT = process.env.OUT || '/workspace/sanguinarium-shots';
const TMP = `/tmp/v07-frames-${tag}`;
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

function stitch(frames, out, cols = 8) {
  const r = spawnSync('python3', ['-'], { input: `
from PIL import Image
frames = ${JSON.stringify(frames)}
out = ${JSON.stringify(out)}
cols = ${cols}
ims = [Image.open(f).convert('RGB') for f in frames]
w, h = ims[0].size
cw, ch = int(w*0.62), int(h*0.72)
cx, cy = (w-cw)//2, int(h*0.12)
ims = [im.crop((cx, cy, cx+cw, cy+ch)) for im in ims]
tw, th = ims[0].size
rows = (len(ims)+cols-1)//cols
sheet = Image.new('RGB', (tw*cols, th*rows), (8,6,8))
for i,im in enumerate(ims):
    sheet.paste(im, ((i%cols)*tw, (i//cols)*th))
sheet.save(out, quality=90)
print('wrote', out, sheet.size)
` });
  if (r.status) {
    process.stderr.write(r.stderr.toString());
    throw new Error('stitch failed');
  }
  process.stdout.write(r.stdout.toString());
}

async function runOne(browser, spec) {
  const { page } = await open(browser, { viewport: { width: 1280, height: 720 } });
  await page.evaluate(([p1, p2, arena]) => {
    SANG.start({ p1, p2, arena, mode: 'treino', difficulty: 0 });
    SANG.app.ctrl[1] = null;
    SANG.app.ctrl[0] = null;
  }, [spec.p1, spec.p2 || 'lilith', spec.arena || 'coliseu']);
  await waitFor(page, () => SANG.match && SANG.match.phase === 'fight', null, 45000);
  await page.evaluate((s) => {
    const m = SANG.match;
    const a = m.fighters[0], b = m.fighters[1];
    a.x = s.ax ?? -1.4; b.x = s.bx ?? 1.4; a.y = 0; b.y = 0;
    a.facing = 1; b.facing = -1; a.meter = 300; a.fury = 100;
    if (s.walk) SANG.app.script[0] = () => 2;
    else if (s.move) m.startMove(a, s.move);
  }, { ax: spec.ax, bx: spec.bx, walk: !!spec.walk, move: spec.move || null });
  await page.waitForTimeout(120);
  const dir = path.join(TMP, spec.id);
  fs.mkdirSync(dir, { recursive: true });
  const frames = [];
  const n = spec.n || 8;
  const interval = spec.interval || 80;
  for (let i = 0; i < n; i++) {
    const fp = path.join(dir, String(i).padStart(2, '0') + '.png');
    await page.locator('canvas').screenshot({ path: fp });
    frames.push(fp);
    await page.waitForTimeout(interval);
  }
  const out = path.join(OUT, `v07-${tag}-${spec.id}.png`);
  stitch(frames, out, spec.cols || n);
  await page.close();
  return out;
}

const SHOTS = [
  { id: 'varkhan-soco-forte', p1: 'varkhan', p2: 'lilith', ax: -1.2, bx: 1.6, n: 8, interval: 70, move: 'hp' },
  { id: 'varkhan-andar', p1: 'varkhan', p2: 'lilith', ax: -3.2, bx: 3.5, n: 8, interval: 90, walk: true },
  { id: 'lilith-lanca', p1: 'lilith', p2: 'varkhan', ax: -1.8, bx: 2.0, n: 8, interval: 80, move: 'lanca' },
  { id: 'kazuro-iaijutsu', p1: 'kazuro', p2: 'varkhan', ax: -1.1, bx: 1.3, n: 8, interval: 70, move: 'iaijutsu' },
  { id: 'impacto-pesado', p1: 'brakkor', p2: 'kazuro', ax: -0.9, bx: 0.7, n: 8, interval: 70, move: 'hp' },
  { id: 'nymera-lanca-gelo', p1: 'nymera', p2: 'pestilus', arena: 'templo', ax: -1.8, bx: 2.0, n: 8, interval: 80, move: 'lanca_gelo' },
  { id: 'azrael-raio', p1: 'azrael', p2: 'magnus', arena: 'catedral', ax: -1.6, bx: 1.8, n: 8, interval: 80, move: 'raio_celeste' },
  { id: 'supergolpe-varkhan', p1: 'varkhan', p2: 'lilith', ax: -1.2, bx: 1.0, n: 8, interval: 110, move: 'execucao' },
];

const only = process.argv[3];
const list = only ? SHOTS.filter((s) => s.id === only) : SHOTS;
const browser = await launch();
const outs = [];
for (const s of list) {
  try {
    const o = await runOne(browser, s);
    console.log('OK', o);
    outs.push(o);
  } catch (e) {
    console.error('FAIL', s.id, e.message);
  }
}
await browser.close();
console.log('done', outs.length + '/' + list.length);
