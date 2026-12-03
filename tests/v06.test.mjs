// v0.6 — Azrael e os próximos lutadores do elenco
import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, BTN, place } from './helpers.mjs';
import { CHARACTERS } from '../src/combat/moves.js';

const D = BTN.down, R = BTN.right, L = BTN.left;
const QCF = (b) => [D, D | R, R | b], QCB = (b) => [D, D | L, L | b], DD = (b) => [D, 0, D | b], BF = (b) => [L, R | b];
function ready(p1, p2) { const m = new Match({ p1, p2 }); while (m.phase !== 'fight') m.step([0, 0]); return m; }
function input(m, list, n, p2 = () => 0) { for (let i = 0; i < n; i++) m.step([list[i] ?? 0, p2(i)]); }

const NEW = ['azrael', 'seraphis', 'dullahan', 'magnus'];

test('v0.6: novos lutadores com 8 especiais, EX, 2 supers, transformação, 4 fatalidades, IA e final do arcade', async () => {
  const { ENDINGS, buildLadder } = await import('../src/modes/arcade.js');
  const { FATALITIES, SUPERS } = await import('../src/fatalities/timelines.js');
  for (const id of NEW) {
    const ch = CHARACTERS[id];
    assert.ok(ch, id);
    assert.equal(ch.specials.length, 8, `${id} especiais`);
    assert.equal(ch.fatalities.length, 4);
    assert.ok(ch.transform && ch.superMove && ch.superMove2 && ch.ai && ch.ai.specials.length >= 6);
    for (const sp of ch.specials) assert.ok(ch.moves[sp.move] && ch.moves[sp.move].name && ch.moves[sp.move].kind === 'special', `${id} ${sp.move}`);
    for (const s of [ch.superMove, ch.superMove2]) {
      assert.ok(ch.moves[s].seq, `${id} ${s} cinematográfico`);
      assert.ok(SUPERS[s], `${id} super timeline ${s}`);
    }
    for (const f of ch.fatalities) {
      assert.ok(f.name && f.motion && f.dur > 0, `${id} ${f.id} meta`);
      assert.ok(FATALITIES[f.id], `${id} fatality timeline ${f.id}`);
    }
    assert.ok(ENDINGS[id] && ENDINGS[id].title && ENDINGS[id].text.join('').length > 80, `${id} final`);
    const lad = buildLadder(id, 2);
    const n = Object.keys(CHARACTERS).length;
    assert.equal(lad.length, n);
    assert.equal(lad[n - 1].p2, id);
  }
});

test('Azrael: Corte Alado dispara pluma; Raio Celeste cai no alvo; Juízo aplica choque', () => {
  const m = ready('azrael', 'varkhan'); place(m, -3, 3);
  let sawFeather = false;
  for (let i = 0; i < 80; i++) {
    m.step([QCF(BTN.lp)[i] ?? 0, 0]);
    if (m.projectiles.some((p) => p.kind === 'feather' && p.alive)) sawFeather = true;
  }
  assert.ok(sawFeather, 'pluma não nasceu');
  assert.ok(m.fighters[1].hp < 1000, `pluma deveria acertar hp=${m.fighters[1].hp}`);

  const m2 = ready('azrael', 'varkhan'); place(m2, -2, 2);
  let sawBolt = false;
  for (let i = 0; i < 90; i++) {
    m2.step([QCB(BTN.lp)[i] ?? 0, 0]);
    if (m2.projectiles.some((p) => p.kind === 'bolt' && p.alive)) sawBolt = true;
  }
  assert.ok(sawBolt, 'raio não apareceu');
  assert.ok(m2.fighters[1].hp < 1000, `raio deveria acertar hp=${m2.fighters[1].hp}`);

  const m3 = ready('azrael', 'varkhan'); place(m3, -0.8, 0.8);
  input(m3, DD(BTN.lp), 50);
  assert.ok(m3.fighters[1].hp < 1000, 'juízo deveria acertar');
  assert.ok(m3.fighters[1].shocked, 'juízo deveria aplicar choque');
});

test('Azrael: Mergulho Celeste é por cima; Asas Cortantes dão múltiplos golpes; Ascensão teleporta', () => {
  const m = ready('azrael', 'varkhan'); place(m, -1.6, 0.9);
  let used = false;
  for (let i = 0; i < 70; i++) {
    m.step([QCF(BTN.lk)[i] ?? 0, 0]);
    if (m.fighters[0].move && m.fighters[0].move.id === 'mergulho_celeste') used = true;
  }
  assert.ok(used, 'mergulho não saiu');
  assert.ok(m.fighters[1].hp < 1000, `mergulho deveria acertar hp=${m.fighters[1].hp}`);
  assert.equal(CHARACTERS.azrael.moves.mergulho_celeste.hits[0].level, 'overhead');

  const m2 = ready('azrael', 'varkhan'); place(m2, -1.2, 1.2);
  const hp0 = m2.fighters[1].hp;
  input(m2, QCB(BTN.lk), 55);
  const hits = m2.events.filter((e) => e.type === 'hit').length;
  assert.ok(hits >= 3, `asas deveriam dar vários golpes (hits=${hits})`);
  assert.ok(m2.fighters[1].hp < hp0);

  const m3 = ready('azrael', 'varkhan'); place(m3, -3, 3);
  const x0 = m3.fighters[0].x;
  input(m3, DD(BTN.lk), 30);
  assert.ok(Math.abs(m3.fighters[0].x - x0) > 0.8, `ascensão deveria teleportar (x0=${x0} x=${m3.fighters[0].x})`);
});


test('Seraphis: Serpente Venenosa é baixa e envenena; Tempestade de Areia deixa nuvem; Maldição paralisa', () => {
  const m = ready('seraphis', 'varkhan'); place(m, -3, 3);
  let saw = false;
  for (let i = 0; i < 90; i++) {
    m.step([QCF(BTN.lp)[i] ?? 0, 0]);
    if (m.projectiles.some((p) => p.kind === 'snake' && p.alive)) saw = true;
  }
  assert.ok(saw, 'serpente não nasceu');
  assert.ok(m.fighters[1].hp < 1000, `serpente deveria acertar hp=${m.fighters[1].hp}`);
  assert.ok(m.fighters[1].poison > 0, 'serpente deveria envenenar');

  const m2 = ready('seraphis', 'varkhan'); place(m2, -2, 2);
  let sand = false;
  for (let i = 0; i < 90; i++) {
    m2.step([QCB(BTN.lp)[i] ?? 0, 0]);
    if (m2.projectiles.some((p) => p.kind === 'sand' && p.alive)) sand = true;
  }
  assert.ok(sand, 'areia não nasceu');

  const m3 = ready('seraphis', 'varkhan'); place(m3, -2.2, 2.2);
  let curse = false;
  for (let i = 0; i < 80; i++) {
    m3.step([QCB(BTN.lk)[i] ?? 0, 0]);
    if (m3.projectiles.some((p) => p.kind === 'curse' && p.alive)) curse = true;
  }
  assert.ok(curse, 'maldição não nasceu');
  assert.ok(m3.fighters[1].hp < 1000 || m3.fighters[1].frozen || m3.fighters[1].poison > 0, 'maldição deveria acertar ou aplicar efeito');
});

test('Seraphis: Dança da Serpente é multi-golpe; Constrição é agarrão de comando; Deslize é baixo', () => {
  const m = ready('seraphis', 'varkhan'); place(m, -1.2, 1.2);
  input(m, QCF(BTN.lk), 55);
  const hits = m.events.filter((e) => e.type === 'hit').length;
  assert.ok(hits >= 3, `dança deveria dar vários golpes (hits=${hits})`);

  let sawGrab = false;
  const m3 = ready('seraphis', 'varkhan'); place(m3, -0.6, 0.6);
  for (let i = 0; i < 50; i++) {
    m3.step([BF(BTN.lk)[i] ?? 0, 0]);
    if (m3.fighters[0].move && m3.fighters[0].move.id === 'constricao') sawGrab = true;
  }
  assert.ok(sawGrab, 'constrição não saiu');
  assert.ok(m3.fighters[1].hp < 1000, `constrição deveria acertar hp=${m3.fighters[1].hp}`);

  const m4 = ready('seraphis', 'varkhan'); place(m4, -1.4, 0.8);
  input(m4, DD(BTN.lk), 40);
  assert.ok(m4.fighters[1].hp < 1000, 'deslize deveria acertar');
  assert.equal(CHARACTERS.seraphis.moves.deslize_areia.hits[0].level, 'low');
});


test('Dullahan: Chama Negra e Gume Espectral acertam; Arremesso da Cabeça teleguia', () => {
  const m = ready('dullahan', 'varkhan'); place(m, -3, 3);
  let fire = false;
  for (let i = 0; i < 90; i++) {
    m.step([QCF(BTN.lp)[i] ?? 0, 0]);
    if (m.projectiles.some((p) => p.kind === 'darkfire' && p.alive)) fire = true;
  }
  assert.ok(fire, 'chama não nasceu');
  assert.ok(m.fighters[1].hp < 1000, `chama deveria acertar hp=${m.fighters[1].hp}`);

  const m2 = ready('dullahan', 'varkhan'); place(m2, -3, 3);
  let slash = false;
  for (let i = 0; i < 80; i++) {
    m2.step([QCB(BTN.lp)[i] ?? 0, 0]);
    if (m2.projectiles.some((p) => p.kind === 'gsplit' && p.alive)) slash = true;
  }
  assert.ok(slash, 'gume não nasceu');
  assert.ok(m2.fighters[1].hp < 1000, 'gume deveria acertar');

  const m3 = ready('dullahan', 'varkhan'); place(m3, -3, 3);
  let head = null;
  for (let i = 0; i < 50; i++) {
    m3.step([QCB(BTN.lk)[i] ?? 0, 0]);
    const p = m3.projectiles.find((x) => x.kind === 'head' && x.alive);
    if (p) head = p;
  }
  assert.ok(head, 'cabeça não nasceu');
  assert.ok(head.home, 'cabeça deveria teleguiar');
});

test('Dullahan: Investida tem superarmadura; Cavalgada é multi-golpe; Chamado é baixo; Passo teleporta', () => {
  const m = ready('dullahan', 'varkhan'); place(m, -1.4, 1.0);
  let used = false;
  for (let i = 0; i < 50; i++) {
    m.step([QCF(BTN.lk)[i] ?? 0, 0]);
    if (m.fighters[0].move && m.fighters[0].move.id === 'investida_cavalo') used = true;
  }
  assert.ok(used, 'investida não saiu');
  assert.ok(CHARACTERS.dullahan.moves.investida_cavalo.armor, 'investida deveria ter superarmadura');
  assert.ok(m.fighters[1].hp < 1000, 'investida deveria acertar');

  const m2 = ready('dullahan', 'varkhan'); place(m2, -1.2, 1.2);
  input(m2, BF(BTN.lp), 55);
  const hits = m2.events.filter((e) => e.type === 'hit').length;
  assert.ok(hits >= 3, `cavalgada deveria dar vários golpes (hits=${hits})`);

  const m3 = ready('dullahan', 'varkhan'); place(m3, -0.8, 0.8);
  input(m3, DD(BTN.lp), 50);
  assert.ok(m3.fighters[1].hp < 1000, 'chamado deveria acertar');
  assert.equal(CHARACTERS.dullahan.moves.chamada_cavalaria.hits[0].level, 'low');

  const m4 = ready('dullahan', 'varkhan'); place(m4, -3, 3);
  const x0 = m4.fighters[0].x;
  input(m4, DD(BTN.lk), 30);
  assert.ok(Math.abs(m4.fighters[0].x - x0) > 0.8, `passo deveria teleportar (x0=${x0} x=${m4.fighters[0].x})`);
});


test('Magnus: Soco em Cruz e Investida de Ombro acertam; Quebra-Ossos é agarrão; Rajada é multi-golpe', () => {
  const m = ready('magnus', 'varkhan'); place(m, -1.3, 1.0);
  input(m, QCF(BTN.lp), 40);
  assert.ok(m.fighters[1].hp < 1000, `cruzado deveria acertar hp=${m.fighters[1].hp}`);

  const m2 = ready('magnus', 'varkhan'); place(m2, -1.4, 1.0);
  let used = false;
  for (let i = 0; i < 50; i++) {
    m2.step([QCF(BTN.lk)[i] ?? 0, 0]);
    if (m2.fighters[0].move && m2.fighters[0].move.id === 'investida_ombro') used = true;
  }
  assert.ok(used && CHARACTERS.magnus.moves.investida_ombro.armor, 'investida com superarmadura');
  assert.ok(m2.fighters[1].hp < 1000, 'investida deveria acertar');

  const m3 = ready('magnus', 'varkhan'); place(m3, -0.6, 0.6);
  let grab = false;
  for (let i = 0; i < 50; i++) {
    m3.step([QCB(BTN.lp)[i] ?? 0, 0]);
    if (m3.fighters[0].move && m3.fighters[0].move.id === 'quebra_ossos') grab = true;
  }
  assert.ok(grab, 'quebra-ossos não saiu');
  assert.ok(m3.fighters[1].hp < 1000, `quebra deveria acertar hp=${m3.fighters[1].hp}`);

  const m4 = ready('magnus', 'varkhan'); place(m4, -1.1, 1.1);
  input(m4, BF(BTN.lp), 55);
  const hits = m4.events.filter((e) => e.type === 'hit').length;
  assert.ok(hits >= 4, `rajada deveria dar vários golpes (hits=${hits})`);
});

test('Magnus: Contra-Punho contra-ataca; Martelo é por cima; Pisão é baixo; Gancho lança', () => {
  const cm = CHARACTERS.magnus.moves;
  assert.ok(cm.contra_punho.counterStance && cm.contra_punho_contra, 'contra-punho deve ter postura e golpe de resposta');

  const m2 = ready('magnus', 'varkhan'); place(m2, -1.0, 0.8);
  input(m2, BF(BTN.lk), 50);
  assert.ok(m2.fighters[1].hp < 1000, 'martelo deveria acertar');
  assert.equal(CHARACTERS.magnus.moves.martelo_brutal.hits[0].level, 'overhead');

  const m3 = ready('magnus', 'varkhan'); place(m3, -0.8, 0.8);
  input(m3, DD(BTN.lk), 50);
  assert.ok(m3.fighters[1].hp < 1000, 'pisão deveria acertar');
  assert.equal(CHARACTERS.magnus.moves.pisao_carrasco.hits[0].level, 'low');

  const m4 = ready('magnus', 'varkhan'); place(m4, -0.5, 0.5);
  input(m4, DD(BTN.lp), 40);
  assert.ok(m4.fighters[1].hp < 1000, 'gancho deveria acertar');
  assert.ok(CHARACTERS.magnus.moves.gancho_devastador.hits[0].launch > 0, 'gancho deveria lançar');
});
