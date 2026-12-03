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
