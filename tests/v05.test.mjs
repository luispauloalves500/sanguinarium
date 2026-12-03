// v0.5 — RX-99, Fenrakk, clareamento da Forja, regressão da bomba tóxica
import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, BTN, place } from './helpers.mjs';

const D = BTN.down, R = BTN.right;
const QCF = (b) => [D, D | R, R | b];
function ready(p1, p2) { const m = new Match({ p1, p2 }); while (m.phase !== 'fight') m.step([0, 0]); return m; }

test('v0.5 regressão: bomba que vira nuvem troca o id do projétil (o visual antigo não é reaproveitado)', () => {
  const m = ready('pestilus', 'varkhan'); place(m, -3, 3);
  let bombId = null, cloudId = null, burst = false;
  for (let i = 0; i < 140; i++) {
    m.step([QCF(BTN.lp)[i] ?? 0, 0]);
    const b = m.projectiles.find((p) => p.kind === 'bomb' && p.alive);
    if (b) bombId = b.id;
    if (m.events.some((e) => e.type === 'burst')) burst = true;
    const c = m.projectiles.find((p) => p.kind === 'bombcloud' && p.alive);
    if (c) cloudId = c.id;
  }
  assert.ok(burst && bombId != null && cloudId != null, `burst=${burst} bomb=${bombId} cloud=${cloudId}`);
  assert.notEqual(cloudId, bombId, `nuvem deve ter id novo (bomb ${bombId} -> cloud ${cloudId})`);
});

import { CHARACTERS } from '../src/combat/moves.js';
const L = BTN.left;
const QCB = (b) => [D, D | L, L | b], DD = (b) => [D, 0, D | b], BF = (b) => [L, R | b];
function input(m, list, n, p2 = () => 0) { for (let i = 0; i < n; i++) m.step([list[i] ?? 0, p2(i)]); }

test('RX-99 e Fenrakk: 8 especiais, EX, 2 supers, transformação, 4 fatalidades, IA e final do arcade', async () => {
  const { ENDINGS, buildLadder } = await import('../src/modes/arcade.js');
  const { FATALITIES, SUPERS } = await import('../src/fatalities/timelines.js');
  for (const id of ['rx99', 'fenrakk']) {
    const ch = CHARACTERS[id];
    assert.equal(ch.specials.length, 8, `${id} especiais`);
    assert.equal(ch.fatalities.length, 4);
    assert.ok(ch.transform && ch.superMove && ch.superMove2 && ch.ai && ch.ai.specials.length >= 6);
    for (const sp of ch.specials) assert.ok(ch.moves[sp.move] && ch.moves[sp.move].name && ch.moves[sp.move].kind === 'special', `${id} ${sp.move}`);
    for (const s of [ch.superMove, ch.superMove2]) {
      assert.ok(ch.moves[s].seq, `${id} ${s} cinematográfico`);
      assert.ok(SUPERS[s], `${id} ${s} timeline`);
    }
    for (const f of ch.fatalities) {
      assert.ok(FATALITIES[f.id] && f.name && f.dur && f.dist, `${id} ${f.id}`);
    }
    const lad = buildLadder(id, 2);
    const n = Object.keys(CHARACTERS).length;
    assert.equal(lad.length, n);
    assert.equal(new Set(lad.slice(0, n - 1).map((s) => s.p2)).size, n - 1);
    assert.equal(lad[n - 1].p2, id);
    assert.ok(ENDINGS[id] && ENDINGS[id].title && ENDINGS[id].text.length >= 2, `${id} final`);
  }
});

test('RX-99: Míssil Teleguiado acerta e teleguia; versão EX dispara rajada', () => {
  const m = ready('rx99', 'varkhan'); place(m, -3, 2);
  let home = false, hit = false;
  for (let i = 0; i < 90; i++) {
    m.step([QCF(BTN.lp)[i] ?? 0, 0]);
    const p = m.projectiles.find((q) => q.kind === 'missile' && q.alive);
    if (p && p.home) home = true;
    if (m.events.some((e) => e.type === 'hit' && e.att === 0)) hit = true;
  }
  assert.ok(home && hit && m.fighters[1].hp < 1000, `home=${home} hit=${hit} hp=${m.fighters[1].hp}`);
  const m2 = ready('rx99', 'varkhan'); place(m2, -3, 3); m2.fighters[0].meter = 150;
  let maxP = 0;
  for (let i = 0; i < 40; i++) {
    m2.step([QCF(BTN.lp | BTN.hp)[i] ?? 0, 0]);
    maxP = Math.max(maxP, m2.projectiles.filter((p) => p.kind === 'missile' && p.alive).length);
  }
  assert.ok(maxP >= 3, `EX espalhou ${maxP} mísseis`);
});

test('RX-99: Laser de Corte acerta à distância; Sobrecarga Elétrica paralisa com choque', () => {
  const m = ready('rx99', 'varkhan'); place(m, -2, 1.5);
  input(m, QCB(BTN.lp), 50);
  assert.ok(m.fighters[1].hp < 1000, `laser hp=${m.fighters[1].hp}`);
  const m2 = ready('rx99', 'varkhan'); place(m2, 0, 1.2);
  let shocked = false;
  for (let i = 0; i < 60; i++) { m2.step([QCB(BTN.lk)[i] ?? 0, 0]); if (m2.fighters[1].state === 'frozen' && m2.fighters[1].shocked) shocked = true; }
  assert.ok(shocked && m2.fighters[1].hp < 1000, 'sobrecarga paralisa');
  assert.equal(m2.fighters[1].frozenIce, false);
});

test('RX-99: Punho Hidráulico tem superarmadura; Propulsão troca de lado; Canhão de Plasma é anti-aéreo', () => {
  const m = ready('rx99', 'varkhan'); place(m, 0, 1.4);
  let armor = false;
  for (let i = 0; i < 50; i++) { m.step([BF(BTN.lp)[i] ?? 0, i === 8 ? BTN.lp : 0]); if (m.events.some((e) => e.type === 'armor')) armor = true; }
  assert.ok(armor && m.fighters[1].hp < 1000, 'armadura do punho');
  const m2 = ready('rx99', 'varkhan'); place(m2, -2, 2);
  input(m2, DD(BTN.lk), 50);
  assert.ok(m2.fighters[0].x > m2.fighters[1].x, 'reapareceu atrás');
  const m3 = ready('rx99', 'varkhan'); place(m3, 0, 1.2);
  m3.fighters[1].y = 1.4; m3.fighters[1].airborne = true; m3.fighters[1].state = 'juggle';
  input(m3, DD(BTN.lp), 40);
  assert.ok(m3.fighters[1].hp < 1000, 'canhão acertou no ar');
});

test('Fenrakk: Corte Lunar dá dois golpes; Mordida da Besta recupera vida; Uivo da Lua acerta de longe', () => {
  const m = ready('fenrakk', 'varkhan'); place(m, 0, 1.3);
  let hits = 0;
  for (let i = 0; i < 50; i++) { m.step([QCF(BTN.lp)[i] ?? 0, 0]); hits += m.drainEvents().filter((e) => e.type === 'hit' && e.att === 0).length; }
  assert.equal(hits, 2, `cortes=${hits}`);
  const m2 = ready('fenrakk', 'varkhan'); place(m2, 0, 1.2);
  m2.fighters[0].hp = 700;
  input(m2, QCB(BTN.lp), 50);
  assert.ok(m2.fighters[0].hp > 700, `curou para ${m2.fighters[0].hp}`);
  assert.ok(m2.fighters[1].hp < 1000, 'mordida acertou');
  const m3 = ready('fenrakk', 'varkhan'); place(m3, -3, 2);
  input(m3, QCB(BTN.lk), 80);
  assert.ok(m3.fighters[1].hp < 1000, `uivo hp=${m3.fighters[1].hp}`);
});

test('Fenrakk: Salto do Predador é por cima; Dança das Garras é multi-golpe; Salto das Sombras troca de lado', () => {
  const tryM = (cmd, bits, dist = 2.2) => { const m = ready('fenrakk', 'varkhan'); place(m, 0, dist); for (let i = 0; i < 80; i++) m.step([cmd[i] ?? 0, bits]); return 1000 - m.fighters[1].hp; };
  assert.ok(tryM(QCF(BTN.lk), BTN.block | D) > 20, 'salto: agachado não segura');
  const m = ready('fenrakk', 'varkhan'); place(m, 0, 1.2);
  let hits = 0;
  for (let i = 0; i < 70; i++) { m.step([BF(BTN.lp)[i] ?? 0, 0]); hits += m.drainEvents().filter((e) => e.type === 'hit' && e.att === 0).length; }
  assert.equal(hits, 5, `garras=${hits}`);
  const m2 = ready('fenrakk', 'varkhan'); place(m2, -2, 2);
  input(m2, DD(BTN.lk), 50);
  assert.ok(m2.fighters[0].x > m2.fighters[1].x, 'reapareceu atrás');
});

test('supergolpes de RX-99 e Fenrakk: cinemática, dano e controle devolvido', () => {
  for (const [id, alt] of [['rx99', false], ['rx99', true], ['fenrakk', false], ['fenrakk', true]]) {
    const m = ready(id, 'varkhan'); place(m, 0, 1.2);
    m.fighters[0].meter = 200;
    let cine = null;
    for (let i = 0; i < 260; i++) { m.step([alt ? (i < 2 ? D : i === 2 ? D | BTN.lk | BTN.hk : 0) : i === 0 ? BTN.lk | BTN.hk : 0, 0]); if (m.cine) cine = m.cine.id; }
    assert.equal(cine, alt ? CHARACTERS[id].superMove2 : CHARACTERS[id].superMove, `${id} ${alt}`);
    assert.ok(1000 - m.fighters[1].hp >= 250, `${id} dano ${1000 - m.fighters[1].hp}`);
    assert.ok(!m.cine && m.fighters[0].state !== 'cinematic');
  }
});
