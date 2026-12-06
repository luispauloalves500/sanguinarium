// Hitboxes, hurtboxes e pushboxes independentes (AABB no plano x/y).
// Hurtboxes segmentadas (cabeça, tronco, braços, pernas) em dados de luta —
// não leem ossos de GLB, para trocar modelos sem reconstruir o combate.
export function worldBox(f, box, ox = f.x, oy = f.y) {
  const [x0, y0, x1, y1] = box;
  return f.facing >= 0
    ? [ox + x0, oy + y0, ox + x1, oy + y1]
    : [ox - x1, oy + y0, ox - x0, oy + y1];
}
export function overlap(a, b) {
  return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
}

function seg(part, box) { return { part, box }; }

function standSegments(f, h, w) {
  const top = h - 0.04;
  return [
    seg('leg', worldBox(f, [-0.22 * w, 0, 0.22 * w, 0.46 * h])),
    seg('torso', worldBox(f, [-0.28 * w, 0.40 * h, 0.28 * w, 0.78 * h])),
    seg('head', worldBox(f, [-0.15 * w, 0.75 * h, 0.15 * w, top])),
    seg('arm', worldBox(f, [-0.40 * w, 0.48 * h, -0.22 * w, 0.74 * h])),
    seg('arm', worldBox(f, [0.22 * w, 0.48 * h, 0.40 * w, 0.74 * h])),
  ];
}

function crouchSegments(f, h, w) {
  const ch = Math.max(1.05, h * 0.62);
  return [
    seg('leg', worldBox(f, [-0.28 * w, 0, 0.28 * w, 0.42 * ch])),
    seg('torso', worldBox(f, [-0.34 * w, 0.32 * ch, 0.34 * w, 0.82 * ch])),
    seg('head', worldBox(f, [-0.16 * w, 0.78 * ch, 0.16 * w, ch])),
    seg('arm', worldBox(f, [-0.44 * w, 0.40 * ch, -0.26 * w, 0.78 * ch])),
    seg('arm', worldBox(f, [0.26 * w, 0.40 * ch, 0.44 * w, 0.78 * ch])),
  ];
}

function airSegments(f, w) {
  const y = f.y, mid = 1.45 * Math.max(1, w * 0.9);
  return [
    seg('leg', [f.x - 0.24 * w, y + 0.08, f.x + 0.24 * w, y + 0.7]),
    seg('torso', [f.x - 0.32 * w, y + 0.55, f.x + 0.32 * w, y + 1.15]),
    seg('head', [f.x - 0.16 * w, y + 1.08, f.x + 0.16 * w, y + mid]),
    seg('arm', [f.x - 0.40 * w, y + 0.7, f.x - 0.22 * w, y + 1.15]),
    seg('arm', [f.x + 0.22 * w, y + 0.7, f.x + 0.40 * w, y + 1.15]),
  ];
}

// Membro estendido no golpe: permite punir whiffs, alinhado à fase ativa.
function attackLimb(f) {
  if (!f.move || !f.move.hits.length) return null;
  const last = f.move.hits[f.move.hits.length - 1];
  const first = f.move.hits[0];
  if (f.mf < first.f0 || f.mf > Math.min(f.move.frames, last.f1 + 10) || !first.box) return null;
  const b = first.box;
  const kind = attackKind(f.move);
  const part = kind === 'kick' ? 'leg' : kind === 'weapon' ? 'arm' : 'arm';
  return seg(part, worldBox(f, [0, b[1], Math.max(0.3, b[2] - 0.2), b[3]]));
}

export function attackKind(move) {
  if (!move) return 'punch';
  const a = String(move.anim || move.id || '');
  if (/kick|clow|sweep|jknee|leap|pisao|slide/i.test(a) || /^(lk|hk|clk|chk|jlk|jhk)/.test(move.id || '')) return 'kick';
  if (/axe|katana|slash|iai|flurry|sword|machado|gume|chain|throwAxe|overhead/i.test(a)) return 'weapon';
  if (/cast|breath|regen|raio|proj|magic|lanca|nevasca/i.test(a) || move.kind === 'special' && move.spawn) return 'power';
  return 'punch';
}

export function hurtSegments(f) {
  if (f.invuln > 0) return [];
  switch (f.state) {
    case 'knockdown': case 'getup': case 'dead': case 'cinematic': case 'thrown': case 'hidden': return [];
  }
  if (f.hidden) return [];
  const h = f.ch.height, w = f.ch.width || 1;
  let out;
  if (f.state === 'juggle' || f.airborne) out = airSegments(f, w);
  else if (f.crouching) out = crouchSegments(f, h, w);
  else out = standSegments(f, h, w);
  const limb = attackLimb(f);
  if (limb) out.push(limb);
  return out;
}

// Lista de AABBs (compatível com o código existente).
export function hurtboxes(f) {
  return hurtSegments(f).map((s) => s.box);
}

export function hitSegment(f, hurt, box) {
  for (const s of hurt) if (overlap(box, s.box)) return s;
  return null;
}

export function pushbox(f) {
  const w = (f.state === 'juggle' ? 0.25 : 0.32) * (f.ch.width || 1);
  return [f.x - w, f.y, f.x + w, f.y + (f.crouching ? 1.1 : f.ch.height - 0.2)];
}

// Lista plana para o overlay de depuração (somente dados de simulação).
export function debugBoxes(m) {
  const out = [];
  if (!m || !m.fighters) return out;
  for (const f of m.fighters) {
    const pb = pushbox(f);
    out.push({ kind: 'push', part: 'push', owner: f.idx, box: pb });
    for (const s of hurtSegments(f)) out.push({ kind: 'hurt', part: s.part, owner: f.idx, box: s.box });
    const mv = f.move;
    if (mv && (f.state === 'attack' || f.state === 'air') && mv.hits) {
      for (const h of mv.hits) {
        if (f.mf < h.f0 || f.mf > h.f1 || !h.box) continue;
        out.push({ kind: 'hit', part: attackKind(mv), owner: f.idx, box: worldBox(f, h.box) });
      }
    }
  }
  for (const p of m.projectiles || []) {
    if (!p.alive || p.delay > 0) continue;
    const [x0, y0, x1, y1] = p.box;
    const box = p.facing >= 0 ? [p.x + x0, p.y + y0, p.x + x1, p.y + y1] : [p.x - x1, p.y + y0, p.x - x0, p.y + y1];
    out.push({ kind: 'hit', part: 'power', owner: p.owner, box });
  }
  return out;
}
