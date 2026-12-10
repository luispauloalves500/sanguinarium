// QA de navegador (Chromium headless + SwiftShader/WebGL): partidas reais com entradas de teclado/toque,
// capturas de tela e verificação de erros de console. Uso: node tools/qa.mjs  (servidor em BASE)
import fs from 'node:fs';
import { launch, open, st, waitFor, toFinish, B } from './lib.mjs';
const OUT = process.env.OUT || '/workspace/sanguinarium-shots';
fs.mkdirSync(OUT, { recursive: true });
const report = { started: new Date().toISOString(), checks: [], errors: [] };
const check = (name, ok, info = {}) => { report.checks.push({ name, ok: !!ok, ...info }); console.log((ok ? 'OK  ' : 'FALHA ') + name, JSON.stringify(info)); };
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tap(page, code, ms = 60) { await page.keyboard.down(code); await sleep(ms); await page.keyboard.up(code); }
async function keys(page, seq, ms = 55) { // seq: arrays de teclas pressionadas simultaneamente
  let held = new Set();
  for (const step of seq) {
    const want = new Set(step);
    for (const k of held) if (!want.has(k)) await page.keyboard.up(k);
    for (const k of want) if (!held.has(k)) await page.keyboard.down(k);
    held = want; await sleep(ms);
  }
  for (const k of held) await page.keyboard.up(k);
}

// bot de teclado para o P1 (Varkhan): usa somente teclas reais
async function keyboardBot(page, maxMs, until) {
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < maxMs) {
    const s = await st(page);
    const m = s.match;
    if (!m || until(m)) return m;
    if (m.phase !== 'fight') { await sleep(120); continue; }
    const [a, b] = m.fighters; const dist = Math.abs(a.x - b.x);
    const fwd = b.x > a.x ? 'KeyD' : 'KeyA', back = fwd === 'KeyD' ? 'KeyA' : 'KeyD';
    n++;
    if (b.state === 'attack' && dist < 1.8 && n % 3 === 0) { await keys(page, [['KeyL']], 260); continue; }
    if (dist > 2.6) {
      if (n % 3 === 0) await keys(page, [['KeyS'], ['KeyS', fwd], [fwd, 'KeyJ'], []]); // Machado do Abismo
      else if (n % 7 === 0) await keys(page, [[back], [fwd, 'KeyJ'], []]); // Corrente da Morte
      else await keys(page, [[fwd]], 320);
    } else if (dist > 1.5) {
      if (n % 4 === 0) await keys(page, [['KeyS'], ['KeyS', fwd], [fwd, 'KeyU'], []]); // Passo Fantasma
      else await keys(page, [[fwd]], 180);
    } else {
      const r = n % 6;
      if (r === 0) await keys(page, [['KeyJ'], [], ['KeyJ'], [], ['KeyK'], []], 70); // Sentença Tripla
      else if (r === 1) await keys(page, [['KeyS', 'KeyI'], ['KeyS'], []], 80); // rasteira
      else if (r === 2) await keys(page, [['KeyO'], []], 80); // agarrão
      else if (r === 3) await keys(page, [['KeyU'], [], ['KeyK'], []], 80);
      else if (r === 4) await keys(page, [['KeyS'], ['KeyS', 'KeyK'], ['KeyS'], []], 80); // gancho
      else await keys(page, [['KeyS'], ['KeyS', back], [back, 'KeyJ'], []]); // Julgamento
    }
  }
  return (await st(page)).match;
}

const browser = await launch();
try {
  // ---------------------------------------------------------------- 1. menus reais por teclado
  {
    const { page, logs } = await open(browser);
    await sleep(1500);
    await shot(page, '01-titulo');
    await tap(page, 'Enter'); await sleep(600);
    check('título -> menu principal', (await st(page)).screen === 'main');
    await shot(page, '02-menu-principal');
    await tap(page, 'KeyS'); await tap(page, 'KeyS'); await tap(page, 'KeyS'); await tap(page, 'KeyS'); await sleep(200); await tap(page, 'Enter'); await sleep(500);
    check('menu: Lista de Golpes abre', (await st(page)).screen === 'moves');
    await shot(page, '03-lista-de-golpes');
    await tap(page, 'Escape'); await sleep(300);
    await tap(page, 'KeyS'); await tap(page, 'Enter'); await sleep(700); // 1 Jogador vs CPU
    check('menu: seleção de lutador', (await st(page)).screen === 'select');
    await tap(page, 'KeyJ'); await sleep(400);  // P1 confirma Varkhan
    await sleep(600);
    await shot(page, '04-selecao-lutador');
    await tap(page, 'KeyJ'); await sleep(900);  // CPU: Lilith
    check('seleção -> arena', (await st(page)).screen === 'arena');
    await sleep(800);
    await shot(page, '05-selecao-arena');
    await tap(page, 'KeyJ'); await sleep(500);  // Coliseu
    let s = await st(page);
    check('luta iniciada pelo fluxo de menus', s.app === 'fight' && s.match.fighters[0].char === 'varkhan' && s.match.fighters[1].char === 'lilith', { arena: 'coliseu' });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    // ------------------------------------------------------------ 2. partida REAL completa: teclado (P1) vs CPU
    let shotMid = false;
    const end = await keyboardBot(page, 330000, (m) => {
      return m.phase === 'finish' || m.phase === 'matchEnd';
    });
    s = await st(page);
    check('partida real chegou ao fim (finish/matchEnd)', s.match && ['finish', 'matchEnd', 'fatality'].includes(s.match.phase), { phase: s.match && s.match.phase, rounds: s.match && s.match.round, fighters: s.match && s.match.fighters });
    check('partida real: golpes conectaram e sangue no chão', s.match.fighters[0].hits > 3 && s.decals > 20, { p1hits: s.match.fighters[0].hits, p2hits: s.match.fighters[1].hits, decals: s.decals });
    report.realMatch = s.match;
    if (s.match.phase === 'finish') await shot(page, '10-finalize-o');
    // se o P1 venceu, executa a Sentença de Sangue pelo teclado
    if (s.match.phase === 'finish' && s.match.result === null) {
      const m = s.match; const winner = m.fighters[0].state !== 'dizzy' ? 0 : 1;
      if (winner === 0) {
        // aproxima e executa Execução Real (↓ → ↓ + K)
        for (let i = 0; i < 30; i++) { const mm = (await st(page)).match; const d = Math.abs(mm.fighters[0].x - mm.fighters[1].x); if (d < 1.6) break; await keys(page, [[mm.fighters[1].x > mm.fighters[0].x ? 'KeyD' : 'KeyA']], 120); }
        const mm = (await st(page)).match; const fwd = mm.fighters[1].x > mm.fighters[0].x ? 'KeyD' : 'KeyA';
        await keys(page, [['KeyS'], ['KeyS', fwd], [fwd], ['KeyS'], ['KeyS', 'KeyK'], []], 50);
      }
      await waitFor(page, () => SANG.match && SANG.match.phase === 'fatality' || SANG.match.phase === 'matchEnd', null, 60000);
      if ((await st(page)).match.phase === 'fatality') { await waitFor(page, () => SANG.match && SANG.match.phase !== 'fatality' || SANG.match.fatal.f > 140); await shot(page, '11-fatalidade-partida-real'); }
    }
    await waitFor(page, () => SANG.state().app === 'results', null, 90000);
    s = await st(page);
    check('resultado exibido após a partida real', s.screen === 'results', { result: s.match.result });
    await shot(page, '12-resultado');
    report.realMatchResult = s.match.result;
    await tap(page, 'Enter'); await sleep(800); // Revanche
    check('revanche reinicia a partida', (await st(page)).app === 'fight');
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- 3. Catedral: luta + especiais + supergolpe por teclado
  {
    const { page, logs } = await open(browser);
    await page.evaluate(async () => { await SANG.start({ p1: 'varkhan', p2: 'lilith', arena: 'catedral', mode: 'cpu', difficulty: 2 }); });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await keyboardBot(page, 25000, (m) => m.fighters[1].hp < 700 || m.phase !== 'fight');
    await shot(page, '06-luta-catedral');
    // supergolpe: 2 barras + U+I de perto
    await page.evaluate(() => { const m = SANG.match; SANG.app.ctrl[1] = null; m.fighters[1].hp = Math.max(m.fighters[1].hp, 500); });
    for (let tries = 0; tries < 4; tries++) {
      await waitFor(page, () => SANG.match && SANG.match.phase === 'fight' && SANG.match.fighters[0].state === 'idle' && SANG.match.fighters[1].state === 'idle', null, 10000).catch(() => {});
      await page.evaluate(() => { const m = SANG.match; m.fighters[0].meter = 300; m.fighters[1].x = Math.min(Math.max(m.fighters[1].x, -5), 5); m.fighters[0].x = m.fighters[1].x - 1.2; });
      await sleep(200);
      await keys(page, [['KeyU', 'KeyI'], []], 80);
      const ok = await waitFor(page, () => SANG.match && SANG.match.cine && SANG.match.cine.f > 60, null, 6000).then(() => true).catch(() => false);
      if (ok) break;
    }
    const sup = (await page.evaluate(() => !!SANG.match.cine));
    await shot(page, '07-supergolpe-execucao-carmesim');
    check('supergolpe por teclado (U+I) iniciou a cinemática', sup);
    await waitFor(page, () => SANG.match && !SANG.match.cine, null, 20000);
    // Lilith especial por toque? (verificado no teste mobile). Aqui: Lança vs Machado colidindo
    await page.evaluate(() => { const m = SANG.match; m.fighters[0].x = -3; m.fighters[1].x = 3; m.fighters[1].hp = 900; SANG.app.script[1] = (f) => { const t = (f % 90); return [2, 2, 6, 6 | 16][t] || 0; }; });
    await sleep(500);
    await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []]);
    await sleep(700);
    const s = await st(page);
    check('projéteis por teclado + roteiro em cena sem erros', s.errors.length === 0, { audio: s.audio.slice(-6) });
    await page.evaluate(() => { delete SANG.app.script[1]; });
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- 4. As 4 Sentenças de Sangue via teclado real
  const FAT = [
    ['varkhan', 'lilith', 'coliseu', 'execucao_real', 1.2, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD'], ['KeyS'], ['KeyS', 'KeyK'], []], 135],
    ['varkhan', 'lilith', 'catedral', 'machado_condenacao', 3.2, [['KeyA'], [], ['KeyD'], [], ['KeyA'], ['KeyA', 'KeyI'], []], 100],
    ['lilith', 'varkhan', 'coliseu', 'explosao_carmesim', 2.5, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD'], [], ['KeyD', 'KeyK'], []], 152],
    ['lilith', 'varkhan', 'catedral', 'ritual_proibido', 1.5, [['KeyA'], [], ['KeyA'], ['KeyA', 'KeyS'], ['KeyS', 'KeyI'], []], 120],
  ];
  let idx = 8;
  for (const [p1, p2, arena, id, dist, seq, frame] of FAT) {
    const { page, logs } = await open(browser);
    await toFinish(page, p1, p2, arena);
    await page.evaluate((dist) => { const m = SANG.match; m.fighters[0].x = m.fighters[1].x - dist; }, dist);
    await waitFor(page, () => SANG.match && ['idle', 'crouch', 'walk'].includes(SANG.match.fighters[0].state), null, 5000).catch(() => {});
    await sleep(200);
    await keys(page, seq, 50);
    let ok = true;
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fatality', null, 8000).catch(() => { ok = false; });
    if (ok) {
      await waitFor(page, (fr) => SANG.match && SANG.match.phase !== 'fatality' || SANG.match.fatal.f >= fr, frame);
      await shot(page, `0${idx}-fatalidade-${id}`.replace(/^0(\d\d)/, '$1'));
      await waitFor(page, () => SANG.match && SANG.match.phase === 'matchEnd', null, 60000);
    }
    const s = await st(page);
    check(`Sentença de Sangue por teclado: ${id}`, ok && s.match.result && s.match.result.fatality === id, { result: s.match.result });
    report.errors.push(...logs, ...s.errors);
    idx++;
    await page.close();
  }
  // ---------------------------------------------------------------- v0.2: Sentenças 3 e 4 por teclado real
  const FAT2 = [
    ['varkhan', 'lilith', 'coliseu', 'correntes_suplicio', 2.5, [['KeyD'], [], ['KeyA'], [], ['KeyD'], ['KeyD', 'KeyJ'], []], 205],
    ['varkhan', 'lilith', 'catedral', 'ruptura_infernal', 1.2, [['KeyS'], [], ['KeyS'], [], ['KeyS'], ['KeyS', 'KeyU'], []], 110],
    ['lilith', 'varkhan', 'coliseu', 'beijo_morte', 1.0, [['KeyD'], [], ['KeyD'], [], ['KeyS'], ['KeyS', 'KeyJ'], []], 215],
    ['lilith', 'varkhan', 'catedral', 'chuva_final', 3.2, [['KeyA'], [], ['KeyS'], [], ['KeyA'], ['KeyA', 'KeyU'], []], 200],
  ];
  let idx2 = 17;
  for (const [p1, p2, arena, id, dist, seq, frame] of FAT2) {
    const { page, logs } = await open(browser);
    await toFinish(page, p1, p2, arena);
    await page.evaluate((dist) => { const m = SANG.match; m.fighters[1].x = 2; m.fighters[0].x = m.fighters[1].x - dist; }, dist);
    await waitFor(page, () => SANG.match && ['idle', 'crouch', 'walk'].includes(SANG.match.fighters[0].state), null, 5000).catch(() => {});
    await sleep(200);
    await keys(page, seq, 50);
    let ok = true;
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fatality', null, 8000).catch(() => { ok = false; });
    if (ok) {
      await waitFor(page, (fr) => SANG.match && SANG.match.phase !== 'fatality' || SANG.match.fatal.f >= fr, frame);
      await shot(page, `${idx2}-fatalidade-${id}`);
      await waitFor(page, () => SANG.match && SANG.match.phase === 'matchEnd', null, 60000);
    }
    const s = await st(page);
    check(`Sentença de Sangue (v0.2) por teclado: ${id}`, ok && s.match.result && s.match.result.fatality === id, { result: s.match.result });
    report.errors.push(...logs, ...s.errors);
    idx2++;
    await page.close();
  }
  // ---------------------------------------------------------------- v0.2: 2º supergolpe por teclado (S + U + I)
  for (const [p1, p2, sid, n] of [['varkhan', 'lilith', 'tribunal', 21], ['lilith', 'varkhan', 'saba', 22]]) {
    const { page, logs } = await open(browser);
    await page.evaluate(async ([p1, p2]) => { await SANG.start({ p1, p2, arena: p1 === 'varkhan' ? 'catedral' : 'coliseu', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; }, [p1, p2]);
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    let got = null;
    for (let tries = 0; tries < 4 && !got; tries++) {
      await page.evaluate(() => { const m = SANG.match; m.fighters[0].meter = 300; m.fighters[0].x = -0.7; m.fighters[1].x = 0.7; });
      await sleep(250);
      await keys(page, [['KeyS'], ['KeyS', 'KeyU', 'KeyI'], ['KeyS'], []], 70);
      got = await waitFor(page, () => SANG.match && SANG.match.cine && SANG.match.cine.f > 70, null, 6000).then(() => page.evaluate(() => SANG.match && SANG.match.cine.id)).catch(() => null);
    }
    await shot(page, `${n}-supergolpe2-${sid}`);
    check(`2º supergolpe por teclado (S+U+I): ${sid}`, got === sid, { got });
    await waitFor(page, () => SANG.match && !SANG.match.cine, null, 20000).catch(() => {});
    const s = await st(page);
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- v0.2: arenas interativas por teclado real
  {
    const { page, logs } = await open(browser);
    const prep = async (arena, p1x, p2x) => {
      await page.evaluate(async ([arena]) => { await SANG.start({ p1: 'varkhan', p2: 'lilith', arena, mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; }, [arena]);
      await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
      await page.evaluate(([a, b]) => { const m = SANG.match; const [f, o] = m.fighters; f.x = a; o.x = b; f.facing = b > a ? 1 : -1; o.facing = -f.facing; f.inp.refacing(f.facing); o.inp.refacing(o.facing); }, [p1x, p2x]);
      await sleep(250);
    };
    // Estátua do Carrasco: P1 de costas para a borda direita, ↑ + O
    await prep('catedral', 7.1, 4.6);
    await page.evaluate(() => { SANG.app.script[1] = () => 2; }); // P2 agachado (não bloqueia golpe alto)
    await keys(page, [['KeyW', 'KeyO'], []], 60);
    await waitFor(page, () => SANG.match && SANG.match.stage.statues[1] === 'down', null, 10000).catch(() => {});
    await sleep(300);
    let r = await page.evaluate(() => ({ statue: SANG.match.stage.statues[1], hp: SANG.match.fighters[1].hp }));
    await shot(page, '23-arena-estatua-do-carrasco');
    check('Catedral: ↑+O derruba a Estátua do Carrasco no oponente', r.statue === 'down' && r.hp === 910, r);
    const ox = await page.evaluate(() => SANG.match && SANG.match.fighters[1].x);
    check('v0.3 bugfix: estátua colide e tira o oponente de baixo dela (não atravessa)', ox <= 3.9, { x: ox });
    await page.evaluate(() => { delete SANG.app.script[1]; });
    // Corrente do Muro: P1 encurralado à esquerda salta por cima
    await prep('coliseu', -7.1, -5.9);
    await keys(page, [['KeyW', 'KeyO'], []], 60);
    await waitFor(page, () => SANG.match && SANG.match.fighters[0].state === 'vault' && SANG.match.fighters[0].sf >= 12, null, 8000).catch(() => {});
    await shot(page, '24-arena-corrente-do-muro');
    await waitFor(page, () => SANG.match && SANG.match.fighters[0].state !== 'vault', null, 8000).catch(() => {});
    await sleep(300);
    r = await page.evaluate(() => ({ x: SANG.match.fighters.map((f) => +f.x.toFixed(2)) }));
    check('Coliseu: ↑+O na Corrente do Muro salta para trás do oponente', r.x[0] > r.x[1], r);
    // Transição: rasteira (↓+I) colada à borda -> Fosso do Coliseu
    await prep('coliseu', 5.9, 6.95);
    await keys(page, [['KeyS', 'KeyI'], ['KeyS'], []], 90);
    await waitFor(page, () => SANG.match && SANG.match.stage.area === 1 && SANG.match.phase === 'fight', null, 60000).catch(() => {});
    await sleep(1200);
    r = await page.evaluate(() => ({ area: SANG.match.stage.area, phase: SANG.match.phase, hp: SANG.match.fighters[1].hp }));
    await shot(page, '25-arena-transicao-fosso');
    check('Transição de cenário por teclado: Coliseu -> Fosso do Coliseu', r.area === 1 && r.phase === 'fight', r);
    await prep('catedral', 5.9, 6.95);
    await keys(page, [['KeyS', 'KeyI'], ['KeyS'], []], 90);
    await waitFor(page, () => SANG.match && SANG.match.stage.area === 1 && SANG.match.phase === 'fight', null, 60000).catch(() => {});
    await sleep(1200);
    r = await page.evaluate(() => ({ area: SANG.match.stage.area, phase: SANG.match.phase }));
    await shot(page, '26-arena-transicao-cripta');
    check('Transição de cenário por teclado: Catedral -> Cripta Profana', r.area === 1 && r.phase === 'fight', r);
    // opção desliga perigos
    await page.evaluate(() => SANG.app.setOption('hazards', '0'));
    await prep('coliseu', 5.9, 6.95);
    await keys(page, [['KeyS', 'KeyI'], ['KeyS'], []], 90);
    await sleep(1500);
    r = await page.evaluate(() => ({ enabled: SANG.match.stage.enabled, area: SANG.match.stage.area, phase: SANG.match.phase }));
    check('Opção "Perigos e transições de arena" desativada: sem transição', !r.enabled && r.area === 0, r);
    await page.evaluate(() => SANG.app.setOption('hazards', '1'));
    const s = await st(page);
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- v0.2: modo Arcade pelo menu
  {
    const { page, logs } = await open(browser);
    await sleep(800);
    await tap(page, 'Enter'); await sleep(500); // título
    await tap(page, 'Enter'); await sleep(600); // Modo Arcade (1º item)
    let s = await st(page);
    await shot(page, '27-arcade-selecao');
    const ladN = await page.evaluate(() => document.querySelectorAll('.ladder li').length);
    check('Arcade: menu abre a seleção com a escada', s.screen === 'select' && ladN === 12, { ladN });
    await tap(page, 'KeyJ'); await sleep(1200);
    s = await st(page);
    check('Arcade: luta 1 começa contra Lilith no Coliseu', s.app === 'fight' && s.match.fighters[1].char === 'lilith', { f: s.match && s.match.fighters.map((f) => f.char) });
    const winNow = async () => {
      await waitFor(page, () => SANG.match && SANG.match.phase === 'fight', null, 20000);
      await page.evaluate(() => { const m = SANG.match; SANG.app.ctrl[1] = null; m.fighters[0].wins = 1; m.fighters[1].hp = 0; SANG.app.timeScale = 3; });
      await waitFor(page, () => SANG.app.state === 'results', null, 120000);
      await page.evaluate(() => { SANG.app.timeScale = 1; });
      await sleep(300);
    };
    await winNow();
    let btns = await page.evaluate(() => [...document.querySelectorAll('#resultMenu button')].map((b) => b.dataset.act));
    check('Arcade: vitória oferece "Próxima luta"', btns[0] === 'next', { btns });
    await page.click('#resultMenu button[data-act="next"]'); await sleep(800);
    s = await st(page);
    check('Arcade: luta 2 é contra Kazuro na Catedral (v0.6: 11 rivais + espelho)', s.match.fighters[1].char === 'kazuro', { f: s.match.fighters.map((f) => f.char) });
    await page.evaluate(() => { SANG.app.arcade.stage = 10; });
    await winNow();
    await page.click('#resultMenu button[data-act="next"]'); await sleep(800);
    s = await st(page);
    check('Arcade: última luta é o Reflexo Sombrio (espelho)', s.match.fighters[1].char === 'varkhan' && (await page.evaluate(() => SANG.app.arcade.stage)) === 11 && (await page.evaluate(() => SANG.app.arcade.ladder.length)) === 12, {});
    await winNow();
    btns = await page.evaluate(() => [...document.querySelectorAll('#resultMenu button')].map((b) => b.dataset.act));
    check('Arcade: última vitória oferece "Ver o final"', btns[0] === 'ending', { btns });
    const hasEnd = await page.$('#resultMenu button[data-act="ending"]');
    if (hasEnd) { await page.click('#resultMenu button[data-act="ending"]'); await sleep(800); }
    s = await st(page);
    const endTxt = await page.evaluate(() => (document.getElementById('endText') || { textContent: '' }).textContent);
    await shot(page, '28-arcade-final-varkhan');
    check('Arcade: tela de final do personagem (pt-BR)', !!hasEnd && s.screen === 'ending' && /Varkhan/.test(endTxt), { len: endTxt.length, hasEnd: !!hasEnd });
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- v0.2: remapeamento de teclas
  {
    const { page, logs } = await open(browser);
    await page.evaluate(() => { SANG.app.screens.show('options'); });
    await sleep(300);
    await page.click('#keymapList button[data-a="lp"]');
    await tap(page, 'KeyF'); await sleep(300);
    const lbl = await page.evaluate(() => document.querySelector('#keymapList button[data-a="lp"]').textContent);
    await shot(page, '29-opcoes-remapeamento');
    const saved = await page.evaluate(() => JSON.parse(SANG.app.settings.keymap1 || '{}'));
    check('Remapeamento: Soco rápido -> F salvo nas opções', lbl === 'F' && saved.lp === 'KeyF', { lbl, saved: saved.lp });
    await page.reload(); await page.waitForFunction(() => window.SANG);
    await page.evaluate(async () => { await SANG.start({ p1: 'varkhan', p2: 'lilith', arena: 'coliseu', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await page.evaluate(() => { window._mv = []; const m = SANG.match; const orig = m.emit.bind(m); m.emit = (e) => { if (e.type === 'move' && e.who === 0) window._mv.push(e.id); orig(e); }; });
    await tap(page, 'KeyF', 70); await sleep(800);
    const mv = await page.evaluate(() => window._mv[0]);
    check('Remapeamento persiste após recarregar e F dispara o soco rápido', mv === 'lp', { mv });
    const lab = await page.evaluate(() => { SANG.app.screens.show('moves'); SANG.app.screens.showMoves('kazuro'); const row = document.querySelector('#moveList table tr:nth-child(2)'); const combos = document.getElementById('moveList').textContent; SANG.app.screens.showMoves('controls'); const ctl = document.getElementById('moveList').textContent; return { lp: row.children[1].textContent, combo: /F, F, K/.test(combos), ctl: /Soco rápido \/ forte\s*F \/ K/.test(ctl) }; });
    await shot(page, '33-lista-golpes-remapeada');
    check('v0.3 bugfix: lista de golpes e controles mostram a tecla remapeada (F)', lab.lp === 'F' && lab.combo && lab.ctl, lab);
    await page.evaluate(() => { SANG.app.screens.show(null); const m = SANG.match; const [f, o] = m.fighters; f.x = 7.1; o.x = 4.6; f.facing = -1; o.facing = 1; f.inp.refacing(-1); o.inp.refacing(1); });
    await page.evaluate(() => { const dev = SANG.app.devices; dev.rebind('grab', 'KeyG'); });
    await sleep(600);
    const hint = await page.evaluate(() => document.getElementById('hint1').textContent);
    check('v0.3 bugfix: dica do HUD do elemento da arena usa a tecla remapeada', /↑ \+ G/.test(hint), { hint });
    await page.evaluate(() => { SANG.app.devices.setBindings(null); SANG.app.setOption('keymap1', ''); });
    const s = await st(page);
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- v0.3: Kazuro e Brakkor
  {
    const { page, logs } = await open(browser);
    await page.evaluate(() => { SANG.app.screens.show('select'); SANG.app.screens.renderPicks && SANG.app.screens.renderPicks(); });
    await sleep(400);
    const cards = await page.evaluate(() => document.querySelectorAll('#scr-select .pick')[0].querySelectorAll('.card').length);
    await page.evaluate(() => { document.querySelectorAll('#scr-select .card[data-p="0"]')[2].click(); document.querySelectorAll('#scr-select .card[data-p="1"]')[3] && document.querySelectorAll('#scr-select .card[data-p="1"]')[3].click(); });
    await sleep(300);
    await shot(page, '30-selecao-12-lutadores');
    check('v0.6: seleção com 12 lutadores (Azrael, Seraphis, Dullahan, Magnus)', cards === 12, { cards });
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#moveTabs button')].map((b) => b.dataset.ch));
    check('v0.6: lista de golpes com abas dos 12 lutadores', tabs.join() === 'varkhan,lilith,kazuro,brakkor,nymera,pestilus,rx99,fenrakk,azrael,seraphis,dullahan,magnus,controls', { tabs });
    // Kazuro: Corte Espectral (↓↘→ + J) e Brakkor: Esmagamento (↓↙← + J, agarrão de comando)
    await page.evaluate(async () => { await SANG.start({ p1: 'kazuro', p2: 'brakkor', arena: 'catedral', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await page.evaluate(() => { window._mv = []; const m = SANG.match; const orig = m.emit.bind(m); m.emit = (e) => { if (e.type === 'move' || e.type === 'proj') window._mv.push(e.id || e.kind); orig(e); }; const [f, o] = m.fighters; f.x = -2.5; o.x = 1.5; });
    await sleep(300);
    let got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(500); got = await page.evaluate(() => window._mv.includes('slash')); }
    await shot(page, '31-kazuro-corte-espectral');
    check('v0.3: Kazuro — Corte Espectral por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-6)) });
    await page.evaluate(async () => { await SANG.start({ p1: 'brakkor', p2: 'kazuro', arena: 'coliseu', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await page.evaluate(() => { window._th = []; const m = SANG.match; const orig = m.emit.bind(m); m.emit = (e) => { if (e.type === 'throw') window._th.push(e.name); orig(e); }; const [f, o] = m.fighters; f.x = -0.6; o.x = 0.5; SANG.app.script[1] = () => 256; });
    await sleep(300);
    got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyA'], ['KeyA', 'KeyJ'], []], 60); await sleep(700); got = await page.evaluate(() => window._th.includes('Esmagamento')); if (!got) await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -0.6; o.x = 0.5; }); }
    await shot(page, '32-brakkor-esmagamento');
    check('v0.3: Brakkor — Esmagamento (agarrão de comando) por teclado vence bloqueio', got, { th: await page.evaluate(() => window._th) });
    await page.evaluate(() => { delete SANG.app.script[1]; });
    const s = await st(page);
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  const FAT3 = [
    ['kazuro', 'varkhan', 'coliseu', 'mil_cortes', 1.3, [6, 4, 6], 'KeyK', 215],
    ['kazuro', 'lilith', 'catedral', 'ultimo_suspiro', 2.6, [4, 4, 6], 'KeyI', 190],
    ['kazuro', 'brakkor', 'coliseu', 'corte_fantasma', 1.3, [2, 4, 2], 'KeyJ', 100],
    ['kazuro', 'varkhan', 'catedral', 'possessao_oni', 3.2, [6, 2, 6], 'KeyU', 235],
    ['brakkor', 'varkhan', 'coliseu', 'devorador_almas', 1.2, [2, 2, 6], 'KeyK', 120],
    ['brakkor', 'lilith', 'catedral', 'fornalha_infernal', 1.5, [4, 6, 2], 'KeyI', 150],
    ['brakkor', 'kazuro', 'coliseu', 'esmagamento_sismico', 2.2, [2, 6, 6], 'KeyU', 150],
    ['brakkor', 'varkhan', 'catedral', 'rasgo_duplo', 1.0, [6, 6, 4], 'KeyJ', 150],
    ['nymera', 'brakkor', 'templo', 'estilhacos_humanos', 1.6, [2, 6, 2], 'KeyK', 185],
    ['nymera', 'varkhan', 'forja', 'frio_absoluto', 3.2, [4, 6, 6], 'KeyI', 215],
    ['nymera', 'lilith', 'templo', 'coracao_gelo', 0.9, [6, 6, 4], 'KeyJ', 110],
    ['nymera', 'kazuro', 'catedral', 'prisao_cristalina', 2.4, [2, 2, 6], 'KeyU', 120],
    ['pestilus', 'varkhan', 'forja', 'decomposicao', 1.8, [2, 4, 2], 'KeyK', 150],
    ['pestilus', 'brakkor', 'templo', 'ultimo_experimento', 1.1, [6, 4, 6], 'KeyI', 176],
    ['pestilus', 'lilith', 'forja', 'enxame_faminto', 3.2, [4, 4, 6], 'KeyJ', 130],
    ['pestilus', 'kazuro', 'coliseu', 'dissecacao', 1.2, [2, 2, 4], 'KeyU', 145],
    ['rx99', 'varkhan', 'forja', 'desmontagem_total', 1.6, [2, 6, 2], 'KeyK', 165],
    ['rx99', 'lilith', 'coliseu', 'incineracao', 3.2, [4, 6, 6], 'KeyI', 100],
    ['rx99', 'brakkor', 'catedral', 'sucata_humana', 0.9, [6, 6, 4], 'KeyJ', 130],
    ['rx99', 'kazuro', 'templo', 'eletrocucao', 2.2, [2, 2, 6], 'KeyU', 140],
    ['fenrakk', 'varkhan', 'forja', 'banquete_lunar', 1.4, [2, 6, 2], 'KeyK', 80],
    ['fenrakk', 'lilith', 'coliseu', 'furia_selvagem', 1.2, [4, 6, 4], 'KeyI', 160],
    ['fenrakk', 'nymera', 'templo', 'lua_vermelha', 3.2, [6, 6, 4], 'KeyJ', 110],
    ['fenrakk', 'pestilus', 'catedral', 'despedacamento', 1.1, [2, 2, 4], 'KeyU', 170],
    ['azrael', 'varkhan', 'catedral', 'julgamento_divino', 1.6, [2, 6, 2], 'KeyK', 150],
    ['azrael', 'lilith', 'coliseu', 'asas_da_morte', 1.2, [4, 6, 4], 'KeyI', 120],
    ['azrael', 'brakkor', 'templo', 'queda_do_ceu', 3.2, [6, 6, 4], 'KeyJ', 160],
    ['azrael', 'nymera', 'forja', 'crucifixao_luz', 1.0, [2, 2, 4], 'KeyU', 160],
    ['seraphis', 'varkhan', 'templo', 'ninho_mortal', 1.6, [2, 6, 2], 'KeyK', 150],
    ['seraphis', 'lilith', 'coliseu', 'maldicao_areia', 2.0, [4, 6, 4], 'KeyI', 150],
    ['seraphis', 'kazuro', 'forja', 'coroa_vipera', 3.2, [6, 6, 4], 'KeyJ', 140],
    ['seraphis', 'pestilus', 'catedral', 'enterro_areia', 1.1, [2, 2, 4], 'KeyU', 160],
    ['dullahan', 'varkhan', 'catedral', 'colecionador_cabecas', 1.5, [2, 6, 2], 'KeyK', 150],
    ['dullahan', 'lilith', 'coliseu', 'cavalgada_final', 2.0, [4, 6, 4], 'KeyI', 140],
    ['dullahan', 'brakkor', 'templo', 'fogueira_negra', 3.2, [6, 6, 4], 'KeyJ', 150],
    ['dullahan', 'kazuro', 'forja', 'corte_limiar', 1.1, [2, 2, 4], 'KeyU', 130],
    ['magnus', 'varkhan', 'coliseu', 'fragmentacao', 1.4, [2, 6, 2], 'KeyK', 140],
    ['magnus', 'lilith', 'catedral', 'punho_carrasco', 1.2, [4, 6, 4], 'KeyI', 130],
    ['magnus', 'nymera', 'templo', 'jaula_costelas', 3.0, [6, 6, 4], 'KeyJ', 140],
    ['magnus', 'fenrakk', 'forja', 'esmagamento_cranio', 1.0, [2, 2, 4], 'KeyU', 150],
  ];
  // v0.4: a cabeça de um lutador alto não sai pelo topo do quadro nas cinemáticas (Brakkor)
  const headTop = (page, i) => page.evaluate((i) => { const v = SANG.app.view, h = v.vf[i].model.rig.head; const p = new h.position.constructor(); h.getWorldPosition(p); p.y += 0.15; p.project(v.cam.camera); return { x: +p.x.toFixed(2), y: +p.y.toFixed(2) }; }, i);
  let idx3 = 40;
  for (const [p1, p2, arena, id, dist, motion, btn, frame] of FAT3) {
    const { page, logs } = await open(browser);
    await toFinish(page, p1, p2, arena);
    await page.evaluate((dist) => { const m = SANG.match; m.fighters[1].x = 2; m.fighters[0].x = m.fighters[1].x - dist; }, dist);
    await waitFor(page, () => SANG.match && ['idle', 'crouch', 'walk'].includes(SANG.match.fighters[0].state), null, 5000).catch(() => {});
    await sleep(200);
    const K = { 2: 'KeyS', 4: 'KeyA', 6: 'KeyD' };
    const seq = [];
    motion.forEach((d, i) => { seq.push(i === motion.length - 1 ? [K[d], btn] : [K[d]]); seq.push([]); });
    await keys(page, seq, 50);
    let ok = true;
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fatality', null, 8000).catch(() => { ok = false; });
    if (ok) {
      await waitFor(page, (fr) => SANG.match && SANG.match.phase !== 'fatality' || SANG.match.fatal.f >= fr, frame);
      await shot(page, `${idx3}-fatalidade-${id}`);
      if (p1 === 'brakkor' || p1 === 'rx99' || p1 === 'azrael' || p1 === 'magnus') { const h = await headTop(page, 0); check(`v0.6: cabeça de ${p1} dentro do quadro na finalização ${id}`, !(Math.abs(h.x) < 1 && h.y > 1), h); }
      await waitFor(page, () => SANG.match && SANG.match.phase === 'matchEnd', null, 60000);
    }
    const s = await st(page);
    check(`${['azrael', 'seraphis', 'dullahan', 'magnus'].includes(p1) ? 'v0.6' : ['rx99', 'fenrakk'].includes(p1) ? 'v0.5' : ['nymera', 'pestilus'].includes(p1) ? 'v0.4' : 'v0.3'}: Sentença de Sangue por teclado: ${id}`, ok && s.match.result && s.match.result.fatality === id, { result: s.match.result });
    report.errors.push(...logs, ...s.errors);
    idx3++;
    await page.close();
  }
  for (const [p1, p2, sid, alt, n] of [['kazuro', 'varkhan', 'tempestade', false, 50], ['kazuro', 'lilith', 'despertar', true, 51], ['brakkor', 'lilith', 'apocalipse', false, 52], ['brakkor', 'kazuro', 'banquete', true, 53], ['nymera', 'brakkor', 'inverno_eterno', false, 54], ['nymera', 'varkhan', 'tumulo_gelo', true, 55], ['pestilus', 'lilith', 'pandemia', false, 56], ['pestilus', 'kazuro', 'praga_negra', true, 57], ['rx99', 'varkhan', 'protocolo_omega', false, 70], ['rx99', 'lilith', 'nucleo_critico', true, 71], ['fenrakk', 'nymera', 'cacada_noturna', false, 72], ['fenrakk', 'kazuro', 'lua_de_sangue', true, 73], ['azrael', 'varkhan', 'queda_eden', false, 90], ['azrael', 'lilith', 'evangelho_negro', true, 91], ['seraphis', 'kazuro', 'imperio_serpente', false, 92], ['seraphis', 'varkhan', 'sarcofago_areia', true, 93], ['dullahan', 'lilith', 'hoste_sem_cabeca', false, 94], ['dullahan', 'kazuro', 'ceifador_estrada', true, 95], ['magnus', 'varkhan', 'tempestade_punhos', false, 96], ['magnus', 'lilith', 'quebra_coluna', true, 97]]) {
    const { page, logs } = await open(browser);
    await page.evaluate(async ([p1, p2]) => { await SANG.start({ p1, p2, arena: { kazuro: 'catedral', brakkor: 'coliseu', nymera: 'templo', pestilus: 'forja', rx99: 'forja', fenrakk: 'templo', azrael: 'catedral', seraphis: 'templo', dullahan: 'catedral', magnus: 'coliseu' }[p1], mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; }, [p1, p2]);
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    let got = null;
    for (let tries = 0; tries < 4 && !got; tries++) {
      await page.evaluate(() => { const m = SANG.match; m.fighters[0].meter = 300; m.fighters[0].x = -0.7; m.fighters[1].x = 0.7; });
      await sleep(250);
      await keys(page, alt ? [['KeyS'], ['KeyS', 'KeyU', 'KeyI'], ['KeyS'], []] : [['KeyU', 'KeyI'], []], 70);
      got = await waitFor(page, () => SANG.match && SANG.match.cine && SANG.match.cine.f > 100, null, 8000).then(() => page.evaluate(() => SANG.match && SANG.match.cine.id)).catch(() => null);
    }
    await shot(page, `${n}-supergolpe-${sid}`);
    if (p1 === 'brakkor' || p2 === 'brakkor' || p1 === 'rx99' || p2 === 'rx99' || p1 === 'azrael' || p2 === 'azrael' || p1 === 'magnus' || p2 === 'magnus') { const who = (p1 === 'brakkor' || p1 === 'rx99' || p1 === 'azrael' || p1 === 'magnus') ? 0 : 1; const h = await headTop(page, who); check(`v0.6: cabeça de ${who ? p2 : p1} dentro do quadro no supergolpe ${sid}`, !(Math.abs(h.x) < 1 && h.y > 1), h); }
    check(`${['azrael', 'seraphis', 'dullahan', 'magnus'].includes(p1) ? 'v0.6' : ['rx99', 'fenrakk'].includes(p1) ? 'v0.5' : ['nymera', 'pestilus'].includes(p1) ? 'v0.4' : 'v0.3'}: supergolpe ${alt ? '2 (S+U+I)' : '1 (U+I)'} por teclado: ${sid}`, got === sid, { got });
    await waitFor(page, () => SANG.match && !SANG.match.cine, null, 20000).catch(() => {});
    const s = await st(page);
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // CPU x CPU com os novos lutadores
  {
    const { page, logs } = await open(browser);
    await page.evaluate(async () => { await SANG.start({ p1: 'brakkor', p2: 'kazuro', arena: 'catedral', mode: 'cpu', cpu1: true, difficulty: 3 }); SANG.app.timeScale = 3; });
    let shotDone = false; const t0 = Date.now();
    while (Date.now() - t0 < 240000) {
      const s = await st(page);
      if (!shotDone && s.match.phase === 'fight' && s.match.fighters.some((f) => f.hp < 600)) { await page.evaluate(() => { SANG.app.timeScale = 1; }); await sleep(400); await shot(page, '34-cpu-brakkor-x-kazuro'); shotDone = true; await page.evaluate(() => { SANG.app.timeScale = 3; }); }
      if (s.app === 'results') break;
      await sleep(500);
    }
    const s = await st(page);
    check('v0.3: CPU x CPU Brakkor x Kazuro completa', s.app === 'results', { result: s.match.result });
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- v0.4: Nymera e Pestilus por teclado
  {
    const { page, logs } = await open(browser);
    const hook = () => page.evaluate(() => { window._mv = []; const m = SANG.match; const orig = m.emit.bind(m); m.emit = (e) => { if (e.type === 'move' || e.type === 'proj' || e.type === 'burst' || e.type === 'freeze' || e.type === 'poison') window._mv.push(e.type === 'move' ? e.id : e.type === 'proj' ? e.kind : e.type); orig(e); }; const [f, o] = m.fighters; f.x = -2.5; o.x = 1.5; });
    await page.evaluate(async () => { await SANG.start({ p1: 'nymera', p2: 'kazuro', arena: 'templo', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await hook(); await sleep(300);
    let got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(350); if (!got) { await sleep(200); } got = await page.evaluate(() => window._mv.includes('icelance')); }
    await shot(page, '60-nymera-lanca-gelo');
    check('v0.4: Nymera — Lança de Gelo (↓→+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-6)) });
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -1.0; o.x = 1.5; window._mv.length = 0; });
    await sleep(500);
    await keys(page, [['KeyS'], ['KeyS', 'KeyA'], ['KeyA', 'KeyU'], []], 60);
    await sleep(900);
    got = await page.evaluate(() => window._mv.includes('trap'));
    await shot(page, '61-nymera-armadilha');
    check('v0.4: Nymera — Armadilha de Gelo (↓←+U) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-6)) });
    await page.evaluate(async () => { await SANG.start({ p1: 'pestilus', p2: 'brakkor', arena: 'forja', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await hook(); await sleep(300);
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -3.2; o.x = 3.2; });
    got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(1400); got = await page.evaluate(() => window._mv.includes('bomb') && window._mv.includes('burst')); }
    await sleep(300);
    await shot(page, '62-pestilus-bomba-nuvem');
    check('v0.4: Pestilus — Bomba Tóxica (↓→+J) faz arco e vira nuvem', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -2.5; o.x = 1.0; window._mv.length = 0; });
    await sleep(500);
    await keys(page, [['KeyA'], ['KeyD', 'KeyJ'], []], 60);
    await sleep(900);
    const pois = await page.evaluate(() => ({ mv: window._mv.slice(-8), poison: SANG.match.fighters[1].poison }));
    await shot(page, '63-pestilus-seringa-veneno');
    check('v0.4: Pestilus — Seringa Venenosa (←→+J) envenena', pois.mv.includes('syringe') && (pois.poison > 0 || pois.mv.includes('poison')), pois);
    report.errors.push(...logs, ...(await st(page)).errors);
    await page.close();
  }
  // ---------------------------------------------------------------- v0.5: RX-99 e Fenrakk por teclado
  {
    const { page, logs } = await open(browser);
    const hook = () => page.evaluate(() => { window._mv = []; const m = SANG.match; const orig = m.emit.bind(m); m.emit = (e) => { if (e.type === 'move' || e.type === 'proj' || e.type === 'freeze' || e.type === 'heal' || e.type === 'teleport') window._mv.push(e.type === 'move' ? e.id : e.type === 'proj' ? e.kind : e.type); orig(e); }; const [f, o] = m.fighters; f.x = -2.5; o.x = 1.5; });
    await page.evaluate(async () => { await SANG.start({ p1: 'rx99', p2: 'varkhan', arena: 'forja', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await hook(); await sleep(300);
    let got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(700); got = await page.evaluate(() => window._mv.includes('missile')); }
    await shot(page, '80-rx99-missil');
    check('v0.5: RX-99 — Míssil Teleguiado (↓→+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -2.0; o.x = 1.0; window._mv.length = 0; });
    await sleep(400);
    await keys(page, [['KeyS'], ['KeyS', 'KeyA'], ['KeyA', 'KeyJ'], []], 60);
    await sleep(800);
    got = await page.evaluate(() => window._mv.includes('laser'));
    await shot(page, '81-rx99-laser');
    check('v0.5: RX-99 — Laser de Corte (↓←+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    await page.evaluate(async () => { await SANG.start({ p1: 'fenrakk', p2: 'lilith', arena: 'templo', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await hook(); await sleep(300);
    got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(500); got = await page.evaluate(() => window._mv.includes('corte_lunar')); }
    await shot(page, '82-fenrakk-corte-lunar');
    check('v0.5: Fenrakk — Corte Lunar (↓→+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -1.0; o.x = 1.0; window._mv.length = 0; });
    await sleep(400);
    await keys(page, [['KeyS'], ['KeyS', 'KeyA'], ['KeyA', 'KeyJ'], []], 60);
    await sleep(700);
    const bite = await page.evaluate(() => ({ mv: window._mv.slice(-8), heal: window._mv.includes('heal') }));
    await shot(page, '83-fenrakk-mordida');
    check('v0.5: Fenrakk — Mordida da Besta (↓←+J) por teclado', bite.mv.includes('mordida'), bite);
    report.errors.push(...logs, ...(await st(page)).errors);
    await page.close();
  }

  // ---------------------------------------------------------------- v0.6: Azrael, Seraphis, Dullahan e Magnus por teclado
  {
    const { page, logs } = await open(browser);
    const hook = () => page.evaluate(() => { window._mv = []; const m = SANG.match; const orig = m.emit.bind(m); m.emit = (e) => { if (e.type === 'move' || e.type === 'proj' || e.type === 'freeze' || e.type === 'teleport') window._mv.push(e.type === 'move' ? e.id : e.type === 'proj' ? e.kind : e.type); orig(e); }; const [f, o] = m.fighters; f.x = -2.5; o.x = 1.5; });
    await page.evaluate(async () => { await SANG.start({ p1: 'azrael', p2: 'varkhan', arena: 'catedral', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await hook(); await sleep(300);
    let got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(700); got = await page.evaluate(() => window._mv.includes('feather') || window._mv.includes('corte_alado')); }
    await shot(page, '90-azrael-corte-alado');
    check('v0.6: Azrael — Corte Alado (↓→+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -2.0; o.x = 1.0; window._mv.length = 0; });
    await sleep(400);
    await keys(page, [['KeyS'], ['KeyS', 'KeyA'], ['KeyA', 'KeyJ'], []], 60);
    await sleep(900);
    got = await page.evaluate(() => window._mv.includes('bolt') || window._mv.includes('raio_celeste'));
    await shot(page, '91-azrael-raio-celeste');
    check('v0.6: Azrael — Raio Celeste (↓←+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });

    await page.evaluate(async () => { await SANG.start({ p1: 'seraphis', p2: 'lilith', arena: 'templo', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await hook(); await sleep(300);
    got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(700); got = await page.evaluate(() => window._mv.includes('snake') || window._mv.includes('serpente')); }
    await shot(page, '92-seraphis-serpente');
    check('v0.6: Seraphis — Serpente Venenosa (↓→+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -2.0; o.x = 1.0; window._mv.length = 0; });
    await sleep(400);
    await keys(page, [['KeyS'], ['KeyS', 'KeyA'], ['KeyA', 'KeyI'], []], 60);
    await sleep(800);
    got = await page.evaluate(() => window._mv.includes('curse') || window._mv.includes('maldicao'));
    await shot(page, '93-seraphis-maldicao');
    check('v0.6: Seraphis — Maldição Ancestral (↓←+I) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });

    await page.evaluate(async () => { await SANG.start({ p1: 'dullahan', p2: 'kazuro', arena: 'catedral', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await hook(); await sleep(300);
    got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(700); got = await page.evaluate(() => window._mv.includes('darkfire') || window._mv.includes('chama_negra')); }
    await shot(page, '94-dullahan-chama-negra');
    check('v0.6: Dullahan — Chama Negra (↓→+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -2.2; o.x = 1.2; window._mv.length = 0; });
    await sleep(900);
    got = false;
    for (let t = 0; t < 4 && !got; t++) {
      await waitFor(page, () => SANG.match && ['idle', 'walk', 'crouch'].includes(SANG.match.fighters[0].state), null, 4000).catch(() => {});
      await keys(page, [['KeyS'], ['KeyS', 'KeyA'], ['KeyA', 'KeyI'], []], 60);
      await sleep(900);
      got = await page.evaluate(() => window._mv.includes('head') || window._mv.includes('arremesso_cabeca'));
    }
    await shot(page, '95-dullahan-cabeca');
    check('v0.6: Dullahan — Arremesso da Cabeça (↓←+I) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });

    await page.evaluate(async () => { await SANG.start({ p1: 'magnus', p2: 'brakkor', arena: 'coliseu', mode: 'cpu', difficulty: 0 }); SANG.app.ctrl[1] = null; });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await hook(); await sleep(300);
    got = false;
    for (let t = 0; t < 3 && !got; t++) { await keys(page, [['KeyS'], ['KeyS', 'KeyD'], ['KeyD', 'KeyJ'], []], 60); await sleep(600); got = await page.evaluate(() => window._mv.includes('soco_cruzado')); }
    await shot(page, '96-magnus-soco-cruzado');
    check('v0.6: Magnus — Soco em Cruz (↓→+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    await page.evaluate(() => { const [f, o] = SANG.match.fighters; f.x = -0.7; o.x = 0.6; window._mv.length = 0; });
    await sleep(900);
    got = false;
    for (let t = 0; t < 4 && !got; t++) {
      await waitFor(page, () => SANG.match && ['idle', 'walk', 'crouch'].includes(SANG.match.fighters[0].state), null, 4000).catch(() => {});
      await keys(page, [['KeyS'], ['KeyS', 'KeyA'], ['KeyA', 'KeyJ'], []], 60);
      await sleep(900);
      got = await page.evaluate(() => window._mv.includes('quebra_ossos') || window._mv.includes('throw'));
    }
    await shot(page, '97-magnus-quebra-ossos');
    check('v0.6: Magnus — Quebra-Ossos (↓←+J) por teclado', got, { mv: await page.evaluate(() => window._mv.slice(-8)) });
    report.errors.push(...logs, ...(await st(page)).errors);
    await page.close();
  }
  // ---------------------------------------------------------------- v0.4: remapeamento do J2 e do gamepad
  {
    const { page, logs } = await open(browser);
    await page.evaluate(() => { SANG.app.screens.show('options'); });
    await sleep(300);
    await page.click('#keymapWho button[data-w="k1"]'); await sleep(200);
    await page.click('#keymapList button[data-a="lp"]');
    await tap(page, 'Numpad7'); await sleep(300);
    const lbl = await page.evaluate(() => document.querySelector('#keymapList button[data-a="lp"]').textContent);
    await page.click('#keymapList button[data-a="grab"]');
    await tap(page, 'Numpad9'); await sleep(300);
    await page.click('#keymapList button[data-a="hp"]');
    await tap(page, 'KeyJ'); await sleep(300);
    const note = await page.evaluate(() => document.getElementById('keymapNote').textContent);
    await shot(page, '64-opcoes-remap-j2');
    const saved = await page.evaluate(() => JSON.parse(SANG.app.settings.keymap2 || '{}'));
    check('v0.4: remapeamento do J2 (Soco rápido -> Num7) salvo', lbl === 'Num7' && saved.lp === 'Numpad7' && saved.grab === 'Numpad9', { lbl, saved });
    check('v0.4: tecla do J1 é recusada para o J2', /Jogador 1/.test(note), { note });
    // gamepad falso (navigator.getGamepads) para o remapeamento
    await page.evaluate(() => { window._pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] }; navigator.getGamepads = () => [window._pad, null, null, null]; });
    await page.click('#keymapWho button[data-w="p0"]'); await sleep(200);
    await page.click('#keymapList button[data-a="lp"]'); await sleep(200);
    await page.evaluate(() => { window._pad.buttons[9].pressed = true; }); await sleep(300);
    await page.evaluate(() => { window._pad.buttons[9].pressed = false; }); await sleep(200);
    const plbl = await page.evaluate(() => document.querySelector('#keymapList button[data-a="lp"]').textContent);
    await shot(page, '65-opcoes-remap-gamepad');
    const psaved = await page.evaluate(() => JSON.parse(SANG.app.settings.padmap1 || '{}'));
    check('v0.4: remapeamento do gamepad J1 (Soco rápido -> Start) salvo', plbl === 'Start' && psaved.lp && psaved.lp[0] === 9, { plbl, psaved });
    await page.reload(); await page.waitForFunction(() => window.SANG);
    await page.bringToFront();
    await page.evaluate(() => { window._pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] }; navigator.getGamepads = () => [window._pad, null, null, null]; });
    await page.evaluate(async () => { await SANG.start({ p1: 'varkhan', p2: 'nymera', arena: 'catedral', mode: 'versus' }); });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await page.mouse.click(640, 400); // garante foco do teclado após o reload
    await sleep(200);
    await page.evaluate(() => { window._mv = []; const m = SANG.match; const orig = m.emit.bind(m); m.emit = (e) => { if (e.type === 'move') window._mv.push(e.who + ':' + e.id); orig(e); }; });
    async function fireRemapped() {
      await tap(page, 'Numpad7', 180); await sleep(400);
      await page.evaluate(() => { if (window._pad) window._pad.buttons[9].pressed = true; }); await sleep(200);
      await page.evaluate(() => { if (window._pad) window._pad.buttons[9].pressed = false; }); await sleep(400);
      return page.evaluate(() => window._mv);
    }
    let mv = await fireRemapped();
    if (!(mv.includes('1:lp') && mv.includes('0:lp'))) mv = await fireRemapped();
    check('v0.4: após recarregar, Num7 dispara o soco do J2 e o Start do gamepad dispara o soco do J1', mv.includes('1:lp') && mv.includes('0:lp'), { mv });
    await page.evaluate(() => { const m = SANG.match; const [f, o] = m.fighters; o.x = 7.1; f.x = 4.6; o.facing = -1; f.facing = 1; o.inp.refacing(-1); f.inp.refacing(1); });
    await sleep(600);
    const hint2 = await page.evaluate(() => document.getElementById('hint2').textContent);
    await shot(page, '66-hud-dica-j2-remapeada');
    check('v0.4 bugfix: dica do HUD do J2 usa a tecla remapeada (Num9, não Num6 fixo)', /↑ \+ Num9/.test(hint2), { hint2 });
    await page.evaluate(() => { for (const p of [0, 1]) { SANG.app.devices.setBindings(null, p); SANG.app.devices.setPad(null, p); } for (const k of ['keymap1', 'keymap2', 'padmap1', 'padmap2']) SANG.app.setOption(k, ''); });
    report.errors.push(...logs, ...(await st(page)).errors);
    await page.close();
  }
  // ---------------------------------------------------------------- 5. 2 jogadores locais no mesmo teclado
  {
    const { page, logs } = await open(browser);
    await page.evaluate(async () => { await SANG.start({ p1: 'lilith', p2: 'varkhan', arena: 'coliseu', mode: 'versus' }); });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    const x0 = await page.evaluate(() => [SANG.match.fighters[0].x, SANG.match.fighters[1].x]);
    await keys(page, [['KeyD', 'ArrowLeft']], 600);
    const x1 = await page.evaluate(() => [SANG.match.fighters[0].x, SANG.match.fighters[1].x]);
    await keys(page, [['Numpad1'], []], 80);
    await keys(page, [['KeyJ'], []], 80);
    await sleep(500);
    const s = await st(page);
    check('2P local: P1 (WASD) e P2 (setas) se movem de forma independente', x1[0] > x0[0] && x1[1] < x0[1], { x0, x1 });
    check('2P local: P2 ataca pelo teclado numérico', s.audio.filter((a) => a === 'whoosh' || a === 'heavyWhoosh' || a === 'hit' || a === 'block').length >= 1, { audio: s.audio });
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- 6. CPU x CPU nas duas arenas (estabilidade de render)
  for (const [arena, p1, p2] of [['coliseu', 'lilith', 'varkhan'], ['catedral', 'lilith', 'varkhan'], ['templo', 'nymera', 'kazuro'], ['forja', 'pestilus', 'brakkor'], ['templo', 'pestilus', 'nymera'], ['forja', 'rx99', 'fenrakk']]) {
    const { page, logs } = await open(browser);
    await page.evaluate(async ([arena, p1, p2]) => { await SANG.start({ p1, p2, arena, mode: 'cpu', cpu1: true, difficulty: 3 }); SANG.app.timeScale = 3; }, [arena, p1, p2]);
    let shotDone = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 240000) {
      const s = await st(page);
      if (!shotDone && s.match.phase === 'fight' && s.match.fighters.some((f) => f.hp < 600)) { await page.evaluate(() => { SANG.app.timeScale = 1; }); await sleep(400); await shot(page, `14-cpu-vs-cpu-${arena}-${p1}-${p2}`); shotDone = true; await page.evaluate(() => { SANG.app.timeScale = 3; }); }
      if (s.app === 'results') break;
      await sleep(500);
    }
    const s = await st(page);
    check(`CPU x CPU completa em ${arena} (${p1} x ${p2})`, s.app === 'results', { result: s.match.result, frames: s.match.frame });
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
  // ---------------------------------------------------------------- 7. Celular (toque)
  {
    const { page, logs } = await open(browser, { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    await sleep(800);
    await page.touchscreen.tap(400, 200); await sleep(500);
    check('celular: toque no título abre menu', (await st(page)).screen === 'main');
    await shot(page, '15-celular-menu');
    await page.evaluate(async () => { await SANG.start({ p1: 'lilith', p2: 'varkhan', arena: 'catedral', mode: 'cpu', difficulty: 0 }); });
    await waitFor(page, () => SANG.match && SANG.match.phase === 'fight');
    await page.evaluate(() => { SANG.app.ctrl[1] = null; });
    const vis = await page.evaluate(() => !document.getElementById('touch').classList.contains('hidden'));
    check('celular: controles de toque visíveis', vis);
    const box = await page.locator('button[data-b="special"]').boundingBox();
    const before = (await st(page)).audio.length;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await sleep(900);
    const s = await st(page);
    const projs = s.audio.slice(-10).filter((a) => a === 'proj').length;
    check('celular: botão ESP dispara Lança Carmesim', projs >= 1, { audio: s.audio.slice(-8) });
    await shot(page, '16-celular-luta');
    report.errors.push(...logs, ...s.errors);
    await page.close();
  }
} catch (e) {
  report.errors.push('QA exception: ' + (e && e.stack || e));
  console.error(e);
} finally {
  await browser.close();
  report.finished = new Date().toISOString();
  report.consoleErrors = report.errors.filter((e) => !/favicon/.test(e));
  report.allPassed = report.checks.every((c) => c.ok) && report.consoleErrors.length === 0;
  fs.writeFileSync(`${OUT}/qa-report.json`, JSON.stringify(report, null, 2));
  console.log('\nRESUMO:', report.checks.filter((c) => c.ok).length + '/' + report.checks.length, 'verificações OK; erros de console:', report.consoleErrors.length);
}
