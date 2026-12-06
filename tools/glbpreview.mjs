// Preview frontal de um GLB servido em 8090.
// Uso: node tools/glbpreview.mjs assets/models/foo.glb /tmp/out.png
import { launch } from './lib.mjs';

const srcArg = process.argv[2];
const out = process.argv[3] || '/tmp/glb-preview.png';
if (!srcArg) { console.error('uso: glbpreview.mjs assets/models/foo.glb out.png'); process.exit(1); }
const srcPath = srcArg.startsWith('/') ? srcArg : '/' + srcArg.replace(/^\.\//, '');
const pageUrl = `http://127.0.0.1:8090/tools/glbpreview.html?src=${encodeURIComponent(srcPath)}`;

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
page.on('response', (r) => { if (r.status() >= 400) errs.push('http ' + r.status() + ' ' + r.url()); });
await page.goto(pageUrl, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => window.__PREVIEW && window.__PREVIEW.ready, null, { timeout: 60000 });
const info = await page.evaluate(() => window.__PREVIEW);
await page.screenshot({ path: out, type: 'png' });
await browser.close();
console.log(JSON.stringify({ out, pageUrl, info, errs }, null, 2));
if (!info || !info.ok) process.exit(1);
