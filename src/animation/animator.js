// Máquina de estados de animação: converte o estado da simulação em pose-alvo.
// Não altera a simulação (somente leitura). v0.9: blends por estado (sem pop), plant fade,
// salto com hang/squat, intro, reações direcionais, estilos de luta por personagem.
import { POSES, STANCE, POSE_KEYS, lerpPose, easeInBack, easeOutBack, easeInOutCubic, easeOutCubic, smoother, overshootPose } from './poses.js';
import * as C from '../core/constants.js';
import { CHARACTERS } from '../combat/moves.js';
import { styleOf, applyStyle } from './styles.js';

const _w = { ...STANCE }, _s = { ...STANCE }, _o = { ...STANCE }, _p = { ...STANCE };

function addScaled(out, off, k) {
  if (!off || !k) return out;
  for (const key of POSE_KEYS) if (off[key]) out[key] += off[key] * k;
  return out;
}

// velocidade de entrada por estado: não força 26 em toda troca (era a origem do "pop")
const ENTER = {
  idle: 11, walk: 16, crouch: 14, jumpsquat: 26, land: 20, air: 13,
  hitstun: 36, blockstun: 28, frozen: 40, juggle: 12, knockdown: 14, dead: 12,
  getup: 16, dodge: 22, dizzy: 8, win: 7, throw: 18, thrown: 16, vault: 14, attack: 22,
};

export class Animator {
  constructor(charId) {
    this.charId = charId;
    this.cur = { ...STANCE };
    this.tmp = { ...STANCE };
    this.lie = 0; this.spin = 0; this.zoff = 0; this.lift = 0; this.tilt = 0;
    this.override = null;
    this.walkPhase = 0;
    this.lastState = 'idle';
    this.hitInfo = null;
    this.smear = 0;
    this.frozen = false;
    this.plantAmount = 1;
    this.plant = true;
  }

  noteHit(e) {
    this.hitInfo = { heavy: !!e.heavy, level: e.level || 'mid', launch: !!e.launch, t: 0, dir: e.dir || 0 };
  }

  target(f, match, time) {
    const out = this.tmp;
    let lie = 0, spin = 0, zoff = 0, lift = 0, tilt = 0, speed = 18, flip = 0, smear = 0;
    const st = f.state;
    const style = styleOf(this.charId);
    const breathe = Math.sin(time * 1.85 + f.idx) * 0.04 * (style.breathe ?? 1);
    const shift = Math.sin(time * 0.55 + f.idx * 1.7) * 0.05 * (style.breathe ?? 1);
    const set = (name) => Object.assign(out, POSES[name] || POSES.stance);
    const mix = (a, b, t) => lerpPose(out, typeof a === 'string' ? (POSES[a] || POSES.stance) : a, typeof b === 'string' ? (POSES[b] || POSES.stance) : b, t);
    const stamp = (layer, k = 1) => addScaled(out, style[layer], k);

    const introPhase = match && match.phase === 'intro' && (st === 'idle' || st === 'walk' || !st);
    if (introPhase) {
      const u = (match.pf || 0) / Math.max(1, C.INTRO_FRAMES);
      if (u < 0.22) {
        mix('stance', 'intro', easeOutCubic(u / 0.22));
        stamp('stance'); stamp('intro', u / 0.22);
      } else if (u < 0.7) {
        set('intro'); stamp('stance'); stamp('intro');
        out.nx += Math.sin((u - 0.22) * 6) * 0.04;
        out.spy += Math.sin((u - 0.22) * 5) * 0.03;
      } else {
        mix('intro', 'stance', easeInOutCubic((u - 0.7) / 0.3));
        stamp('stance'); stamp('intro', 1 - (u - 0.7) / 0.3);
      }
      out.spx += breathe * 0.5; out.py += breathe * 0.2;
      lift += (style.liftIdle || 0) * (u < 0.7 ? Math.min(1, u / 0.25) : 1);
      speed = style.blendIdle || 7;
      return { pose: out, lie, spin, zoff, lift, tilt, speed, air: false, plant: true, flip, smear };
    }

    if (f.move && (st === 'attack' || st === 'air')) {
      const m = f.move, anim = m.anim || 'jab';
      const hits = m.hits;
      let k0, k1;
      if (hits.length) { k0 = hits[0].f0; k1 = hits[hits.length - 1].f1; }
      else if (m.spawn) { k0 = m.spawn[0].f; k1 = k0 + 6; }
      else { k0 = Math.min(10, m.frames * 0.3); k1 = m.frames * 0.7; }
      const wName = POSES[anim + '_w'] ? anim + '_w' : 'jab_w';
      const sName = POSES[anim + '_s'] ? anim + '_s' : 'jab_s';
      const midName = POSES[anim + '_m'] ? anim + '_m' : null;
      const rName = POSES[anim + '_r'] ? anim + '_r' : null;
      const wind = POSES[wName], strike = POSES[sName];
      const midP = midName ? POSES[midName] : lerpPose(_w, wind, strike, 0.42);
      const recP = rName ? POSES[rName] : lerpPose(_s, strike, POSES.stance, 0.45);
      const ov = (m.kind === 'super' ? 0.38 : (hits[0] && hits[0].heavy ? 0.32 : 0.22)) * (style.overshoot ?? 1);
      const follow = overshootPose(wind, strike, ov, _o);
      const base = st === 'air' ? 'jumpUp' : m.crouch ? 'crouch' : 'stance';
      const snap = 20 + 18 * (style.overshoot ?? 1);
      const recov = 10 + 8 / (style.overshoot ?? 1);
      if ((anim === 'rage' || m.multi) && hits.length > 1) {
        let i = hits.findIndex((h) => f.mf <= h.f1);
        if (i < 0) i = hits.length - 1;
        const h = hits[i], prevEnd = i > 0 ? hits[i - 1].f1 : 0;
        if (f.mf < h.f0) {
          mix(i ? sName : base, wName, easeInBack((f.mf - prevEnd) / Math.max(1, h.f0 - prevEnd)));
          speed = 22 + snap * 0.3;
        } else {
          const mid = (f.mf - h.f0) / Math.max(1, h.f1 - h.f0);
          if (mid < 0.4) mix(wName, midP, easeOutCubic(mid / 0.4));
          else mix(midP, follow, easeOutBack(Math.min(1, (mid - 0.4) / 0.6)));
          smear = 0.7 * (1 - mid);
          speed = 36 + snap * 0.4;
        }
      } else if (f.mf < k0) {
        const u = f.mf / Math.max(1, k0);
        if (u < 0.72) mix(base, wName, easeInBack(u / 0.72));
        else mix(wName, midP, easeInOutCubic((u - 0.72) / 0.28));
        speed = 22 + snap * 0.3;
      } else if (f.mf <= k1) {
        const u = (f.mf - k0) / Math.max(1, k1 - k0);
        if (u < 0.28) mix(wName, midP, easeOutCubic(u / 0.28));
        else if (u < 0.62) mix(midP, follow, easeOutBack((u - 0.28) / 0.34));
        else mix(follow, sName, easeOutCubic((u - 0.62) / 0.38));
        smear = (1 - u) * (m.kind === 'super' || (hits[0] && hits[0].heavy) ? 0.85 : 0.45);
        speed = 40 + snap * 0.4;
      } else {
        const r = (f.mf - k1) / Math.max(1, m.frames - k1);
        if (r < 0.28) mix(sName, recP, easeOutCubic(r / 0.28));
        else mix(recP, base, easeInOutCubic((r - 0.28) / 0.72));
        speed = recov;
      }
      stamp('stance', 0.35);
      stamp('attack');
      if (m.crouch) stamp('crouch', 0.4);
      if (st === 'air') stamp('jump', 0.5);
      if (anim === 'spin' && f.mf >= 8 && f.mf <= 40) spin = (f.mf - 8) * 0.42;
      if (m.leap && f.mf >= m.leap.f0 && f.mf <= m.leap.f1) lift = Math.sin(((f.mf - m.leap.f0) / (m.leap.f1 - m.leap.f0)) * Math.PI) * m.leap.h;
      if (m.id === 'fury_on') lift = Math.sin(Math.min(1, f.mf / 40) * Math.PI) * 0.25;
      if (anim === 'regen') lift = 0.15 + Math.sin(time * 3) * 0.05;
      if (st === 'air') lift = 0;
    } else {
      switch (st) {
        case 'idle':
          if (f.blocking) { set('block'); stamp('stance', 0.5); stamp('block'); speed = 16; }
          else {
            set('stance');
            stamp('stance');
            out.spx += breathe; out.py += breathe * 0.45;
            out.spy += shift; out.lAz += shift * 0.35; out.lBz -= shift * 0.35;
            out.aAz += breathe * 0.6; out.aBz -= breathe * 0.6;
            out.nx += breathe * 0.25;
            lift += style.liftIdle || 0;
            speed = style.blendIdle || 10;
          }
          break;
        case 'walk': {
          const vx = Math.abs(f.vx || 0.05);
          this.walkPhase += Math.max(0.08, vx * 9) * (style.walkRate ?? 1);
          const ph = this.walkPhase;
          const s = Math.sin(ph), c = Math.cos(ph);
          const pass = POSES.walkPass || POSES.stance;
          const extA = POSES.walkExtA || POSES.walkA;
          const extB = POSES.walkExtB || POSES.walkB;
          // ciclo de 4 beats: pass -> extensão -> apoio -> pass
          if (s >= 0) {
            const t = 0.5 - 0.5 * c;
            if (t < 0.5) mix('walkA', extA, easeInOutCubic(t / 0.5));
            else mix(extA, pass, easeInOutCubic((t - 0.5) / 0.5));
          } else {
            const t = 0.5 + 0.5 * c;
            if (t < 0.5) mix('walkB', extB, easeInOutCubic(t / 0.5));
            else mix(extB, pass, easeInOutCubic((t - 0.5) / 0.5));
          }
          out.py += Math.abs(s) * 0.045 * (style.walkBob ?? 1);
          out.spx += Math.abs(s) * 0.04 * (style.walkBob ?? 1);
          stamp('stance', 0.7);
          stamp('walk');
          lift += (style.liftIdle || 0) * 0.7;
          speed = style.blendWalk || 20;
          break;
        }
        case 'crouch':
          set(f.blocking ? 'crouchBlock' : 'crouch');
          stamp('stance', 0.4); stamp('crouch');
          out.spx += breathe * 0.3; speed = 16; break;
        case 'blockstun':
          set(f.crouching ? 'crouchBlock' : 'block');
          stamp('block', 0.6);
          tilt = this.hitInfo && this.hitInfo.perfect ? -0.04 : this.hitInfo && this.hitInfo.heavy ? -0.14 : -0.08;
          smear = this.hitInfo && this.hitInfo.heavy ? 0.2 : 0.08;
          speed = 32; break;
        case 'vault': {
          const t = Math.min(1, f.sf / 38);
          if (f.swing) {
            if (t < 0.25) mix('jumpUp', 'castUp_s', easeOutCubic(t / 0.25));
            else if (t < 0.75) mix('castUp_s', 'jkick_s', easeOutBack(Math.min(1, (t - 0.25) / 0.2)));
            else mix('jkick_s', 'jumpDown', easeInOutCubic((t - 0.75) / 0.25));
            speed = 16; break;
          }
          flip = smoother(Math.min(1, t / 0.9)) * Math.PI * 2;
          if (t < 0.2) mix('jumpUp', 'tuck', easeInOutCubic(t / 0.2));
          else if (t < 0.7) set('tuck');
          else mix('tuck', 'jumpDown', easeOutCubic((t - 0.7) / 0.3));
          speed = 14; break;
        }
        case 'jumpsquat': set('jumpSquat'); stamp('jump', 0.5); speed = 28; break;
        case 'land': {
          const u = Math.min(1, (f.sf || 0) / 8);
          if (u < 0.4) mix('jumpDown', 'land', easeOutCubic(u / 0.4));
          else mix('land', 'stance', easeOutCubic((u - 0.4) / 0.6));
          stamp('jump', 0.3 * (1 - u));
          out.py -= 0.025 * Math.max(0, 1 - u);
          speed = 22; break;
        }
        case 'air': {
          const vy = f.vy || 0;
          if (Math.abs(vy) < 0.045) set('jumpHang');
          else if (vy > 0.02) set('jumpUp');
          else set('jumpDown');
          stamp('jump');
          stamp('stance', 0.25);
          if (style.liftIdle) lift += style.liftIdle * 0.5;
          speed = 12; break;
        }
        case 'hitstun': {
          const hi = this.hitInfo;
          const heavy = !!(hi && hi.heavy) || f.comboHits >= 3;
          const low = (hi && hi.level === 'low') || false;
          const launch = !!(hi && hi.launch);
          const turn = !launch && (heavy || (f.comboHits % 2 === 1)) && !low;
          const stumble = !launch && heavy && (f.sf || 0) > 5;
          if (launch) set('hitLaunch');
          else if (stumble) set('hitStumble');
          else if (turn) set('hitTurn');
          else if (heavy) set(low ? 'hitLow' : 'hitHeavy');
          else set(low ? 'hitLow' : (f.comboHits % 2 ? 'hitHigh' : 'hitLow'));
          stamp('hit');
          stamp('stance', 0.2);
          const dir = (hi && hi.dir) || f.facing || 1;
          tilt = (heavy ? -0.16 : -0.07) * (dir >= 0 ? 1 : -1);
          zoff += (hi && hi.dir ? hi.dir : 0) * (heavy ? 0.04 : 0.02);
          smear = heavy ? 0.35 : 0.15;
          speed = (f.sf || 0) < 3 ? 70 : 11;
          break;
        }
        case 'frozen': set('frozen'); speed = 50; break;
        case 'juggle': {
          const fall = Math.max(0, Math.min(1, -(f.vy || 0) / 0.14));
          mix('hitLaunch', 'lying', fall * 0.55);
          stamp('hit', 0.3);
          lie = Math.min(0.92, 0.28 + Math.min(1, f.sf / 20) * 0.3 + fall * 0.32);
          speed = 9; break;
        }
        case 'knockdown': case 'dead': {
          const k = Math.min(1, f.sf / 16);
          if (k < 0.4) mix('tumble', 'knockSit', easeOutCubic(k / 0.4));
          else mix('knockSit', 'lying', easeInOutCubic((k - 0.4) / 0.6));
          lie = 0.55 + 0.45 * easeOutCubic(k);
          lift = f.sf < 12 ? Math.sin(Math.min(1, f.sf / 12) * Math.PI) * 0.11 : 0;
          speed = 13; break;
        }
        case 'getup': {
          const u = Math.min(1, f.sf / C.GETUP_FRAMES);
          if (u < 0.32) mix('lying', 'getupReach', easeOutCubic(u / 0.32));
          else if (u < 0.68) mix('getupReach', 'getupRise', easeInOutCubic((u - 0.32) / 0.36));
          else mix('getupRise', 'crouch', easeInOutCubic((u - 0.68) / 0.32));
          lie = 1 - easeOutCubic(u);
          stamp('crouch', 0.4 * Math.max(0, (u - 0.5) / 0.5));
          speed = 16; break;
        }
        case 'dodge': {
          set('dodge');
          const t = f.sf / C.DODGE_FRAMES;
          zoff = Math.sin(t * Math.PI) * 1.1 * (f.idx === 0 ? 1 : -1);
          smear = Math.sin(t * Math.PI) * 0.6;
          speed = 24; break;
        }
        case 'dizzy': set('dizzy'); tilt = Math.sin(time * 2.1) * 0.12; out.spz = Math.sin(time * 1.7) * 0.15; stamp('stance', 0.3); speed = 6; break;
        case 'win': {
          const ch = CHARACTERS[this.charId];
          const wp = ch.winPose || 'winVarkhan';
          const u = Math.min(1, (f.sf || 0) / 28);
          if (u < 1) mix('stance', wp, easeOutBack(u));
          else set(wp);
          stamp('stance', 0.2 * (1 - u));
          if (ch.winLift) lift = ch.winLift + Math.sin(time * 2) * 0.06;
          else if (style.liftIdle) lift = style.liftIdle + Math.sin(time * 2) * 0.04;
          speed = 7; break;
        }
        case 'throw': set(f.sf < 30 ? 'grab_s' : 'overhead_s'); speed = 20; break;
        case 'thrown': set('thrown'); lift = f.sf < 30 ? Math.min(0.5, f.sf * 0.03) : 0; speed = 16; break;
        default: set('stance'); stamp('stance');
      }
    }
    const air = st === 'air' || st === 'juggle' || st === 'thrown' || (f.y || 0) > 0.05;
    const plant = st !== 'walk' && st !== 'air' && st !== 'juggle' && st !== 'vault';
    return { pose: out, lie, spin, zoff, lift, tilt, speed, air, plant, flip, smear };
  }

  update(f, match, time, dt) {
    const stopping = match && match.hitstop > 0 && (f.state === 'attack' || f.state === 'hitstun' || f.state === 'blockstun' || f.state === 'air');
    this.frozen = !!stopping;
    if (stopping) return this.cur;

    let t;
    if (this.override) t = this.override;
    else t = this.target(f, match, time);

    if (f.state !== this.lastState) {
      const enter = ENTER[f.state] ?? 14;
      // acelera um pouco na entrada, sem o salto bruto para 26 de toda troca
      t.speed = Math.max(t.speed, enter);
      this.lastState = f.state;
    }
    const k = 1 - Math.exp(-dt * t.speed);
    for (const key of POSE_KEYS) this.cur[key] += (t.pose[key] - this.cur[key]) * k;
    const k2 = 1 - Math.exp(-dt * 12);
    this.lie += (t.lie - this.lie) * (1 - Math.exp(-dt * 9));
    this.zoff += (t.zoff - this.zoff) * Math.min(1, k * 1.5);
    this.lift += (t.lift - this.lift) * k2;
    this.tilt += (t.tilt - this.tilt) * k2;
    this.smear += ((t.smear || 0) - this.smear) * (1 - Math.exp(-dt * 18));
    this.spin = t.spin;
    this.flip = t.flip || 0;
    this.air = !!t.air;
    const wantPlant = t.plant !== false ? 1 : 0;
    this.plantAmount += (wantPlant - this.plantAmount) * (1 - Math.exp(-dt * 14));
    this.plant = this.plantAmount > 0.2;
    if (this.hitInfo) this.hitInfo.t += dt;
    return this.cur;
  }
}
