// Verifica a build publicada (GitHub Pages): carrega, joga uma partida CPU x CPU curta e coleta erros de console.
import { launch, open, waitFor } from './lib.mjs';
const URL = process.argv[2] || 'https://luispauloalves500.github.io/sanguinarium/';
const OUT = process.argv[3];
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const page = await ctx.newPage();
const errs = []; const fails = [];
const glbHits = [];
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('response', (r) => {
  if (r.status() >= 400) fails.push(r.status() + ' ' + r.url());
  if (/(lilith|pestilus|nymera|varkhan)\.glb/i.test(r.url())) glbHits.push({ status: r.status(), url: r.url(), bytes: Number(r.headers()['content-length'] || 0) });
});
await page.goto(URL + '?debug=1', { waitUntil: 'load' });
await page.waitForFunction(() => window.SANG, null, { timeout: 60000 });
const ver = await page.evaluate(() => window.SANG.version || null);
await page.evaluate(async () => { await SANG.start({ p1: 'pestilus', p2: 'lilith', arena: 'catedral', mode: 'cpu', difficulty: 2, cpu1: true }); });
await page.waitForFunction(() => SANG.match && SANG.match.phase === 'fight', null, { timeout: 60000 });
await new Promise((r) => setTimeout(r, 8000));
const s = await page.evaluate(() => {
  const m = SANG.match;
  const vf = (SANG.app.view && SANG.app.view.vf) || [];
  return {
    frame: m.frame,
    hp: m.fighters.map((f) => f.hp),
    appErrors: SANG.app.errors,
    pestilusGlb: !!(vf[0] && vf[0].id === 'pestilus' && vf[0].model && vf[0].model.glb),
    lilithGlb: !!(vf[1] && vf[1].id === 'lilith' && vf[1].model && vf[1].model.glb),
    p1: vf[0] && vf[0].id,
    p2: vf[1] && vf[1].id,
    version: (window.SANG && SANG.version) || null,
  };
});
if (OUT) await page.screenshot({ path: OUT });
const hit = (name) => glbHits.some((h) => new RegExp(name + '\\.glb', 'i').test(h.url) && h.status === 200);
const glbOk = s.lilithGlb && s.pestilusGlb && hit('lilith') && hit('pestilus') && hit('nymera') && hit('varkhan');
console.log(JSON.stringify({ url: URL, version: ver, ...s, glbHits, consoleErrors: errs, httpFailures: fails, ok: !errs.length && !fails.length && !s.appErrors.length && s.frame > 100 && glbOk }));
await b.close();
