// Máquina de estados de animação: converte o estado da simulação em pose-alvo.
// Não altera a simulação (somente leitura). v0.7: curvas com antecipação, impacto,
// recuperação e follow-through; andar/idle com peso; reações variadas; freeze no hit-stop.
import { POSES, STANCE, POSE_KEYS, lerpPose, easeInBack, easeOutBack, easeInOutCubic, easeOutCubic, smoother, overshootPose } from './poses.js';
import * as C from '../core/constants.js';
import { CHARACTERS } from '../combat/moves.js';

const _w = { ...STANCE }, _s = { ...STANCE }, _o = { ...STANCE }, _p = { ...STANCE };

export class Animator {
  constructor(charId) {
    this.charId = charId;
    this.cur = { ...STANCE };
    this.tmp = { ...STANCE };
    this.lie = 0; this.spin = 0; this.zoff = 0; this.lift = 0; this.tilt = 0;
    this.override = null; // pose forçada por timeline cinematográfica
    this.walkPhase = 0;
    this.lastState = 'idle';
    this.hitInfo = null; // { heavy, level, launch, t } — só visual
    this.smear = 0; // 0..1 alongamento visual na direção do golpe
    this.frozen = false;
  }

  // chamado pelo render a partir de eventos de hit (não pela simulação)
  noteHit(e) {
    this.hitInfo = { heavy: !!e.heavy, level: e.level || 'mid', launch: !!e.launch, t: 0 };
  }

  target(f, match, time) {
    const out = this.tmp;
    let lie = 0, spin = 0, zoff = 0, lift = 0, tilt = 0, speed = 18, flip = 0, smear = 0;
    const st = f.state;
    const breathe = Math.sin(time * 1.85 + f.idx) * 0.04;
    const shift = Math.sin(time * 0.55 + f.idx * 1.7) * 0.05;
    const set = (name) => Object.assign(out, POSES[name] || POSES.stance);
    const mix = (a, b, t) => lerpPose(out, typeof a === 'string' ? (POSES[a] || POSES.stance) : a, typeof b === 'string' ? (POSES[b] || POSES.stance) : b, t);
    if (f.move && (st === 'attack' || st === 'air')) {
      const m = f.move, anim = m.anim || 'jab';
      const hits = m.hits;
      let k0, k1;
      if (hits.length) { k0 = hits[0].f0; k1 = hits[hits.length - 1].f1; }
      else if (m.spawn) { k0 = m.spawn[0].f; k1 = k0 + 6; }
      else { k0 = Math.min(10, m.frames * 0.3); k1 = m.frames * 0.7; }
      const wName = POSES[anim + '_w'] ? anim + '_w' : 'jab_w';
      const sName = POSES[anim + '_s'] ? anim + '_s' : 'jab_s';
      const wind = POSES[wName], strike = POSES[sName];
      const follow = overshootPose(wind, strike, m.kind === 'super' ? 0.38 : (hits[0] && hits[0].heavy ? 0.32 : 0.22), _o);
      const base = st === 'air' ? 'jumpUp' : m.crouch ? 'crouch' : 'stance';
      if ((anim === 'rage' || m.multi) && hits.length > 1) {
        let i = hits.findIndex((h) => f.mf <= h.f1);
        if (i < 0) i = hits.length - 1;
        const h = hits[i], prevEnd = i > 0 ? hits[i - 1].f1 : 0;
        if (f.mf < h.f0) {
          mix(i ? sName : base, wName, easeInBack((f.mf - prevEnd) / Math.max(1, h.f0 - prevEnd)));
          speed = 28;
        } else {
          const mid = (f.mf - h.f0) / Math.max(1, h.f1 - h.f0);
          mix(wName, follow, easeOutBack(Math.min(1, mid * 1.4)));
          smear = 0.7 * (1 - mid);
          speed = 48;
        }
      } else if (f.mf < k0) {
        // antecipação: ease-in-back puxa um pouco para trás antes de chegar à preparação
        mix(base, wName, easeInBack(f.mf / Math.max(1, k0)));
        speed = 28;
      } else if (f.mf <= k1) {
        // impacto: overshoot no começo da janela ativa, depois assenta no golpe
        const u = (f.mf - k0) / Math.max(1, k1 - k0);
        if (u < 0.35) mix(wName, follow, easeOutBack(u / 0.35));
        else mix(follow, sName, easeOutCubic((u - 0.35) / 0.65));
        smear = (1 - u) * (m.kind === 'super' || (hits[0] && hits[0].heavy) ? 0.85 : 0.45);
        speed = 52;
      } else {
        // recuperação: passa pelo follow-through e volta à base
        const r = (f.mf - k1) / Math.max(1, m.frames - k1);
        if (r < 0.22) mix(sName, follow, easeOutCubic(r / 0.22));
        else mix(follow, base, easeInOutCubic((r - 0.22) / 0.78));
        speed = 15;
      }
      if (anim === 'spin' && f.mf >= 8 && f.mf <= 40) spin = (f.mf - 8) * 0.42;
      if (m.leap && f.mf >= m.leap.f0 && f.mf <= m.leap.f1) lift = Math.sin(((f.mf - m.leap.f0) / (m.leap.f1 - m.leap.f0)) * Math.PI) * m.leap.h;
      if (m.id === 'fury_on') lift = Math.sin(Math.min(1, f.mf / 40) * Math.PI) * 0.25;
      if (anim === 'regen') lift = 0.15 + Math.sin(time * 3) * 0.05;
      if (st === 'air') lift = 0;
    } else {
      switch (st) {
        case 'idle':
          if (f.blocking) set('block');
          else {
            set('stance');
            out.spx += breathe; out.py += breathe * 0.45;
            out.spy += shift; out.lAz += shift * 0.35; out.lBz -= shift * 0.35;
            out.aAz += breathe * 0.6; out.aBz -= breathe * 0.6;
            out.nx += breathe * 0.25;
          }
          speed = 10; break;
        case 'walk': {
          // ciclo de 4 tempos: A → passagem → B → passagem, com bob de quadril
          const vx = Math.abs(f.vx || 0.05);
          this.walkPhase += Math.max(0.08, vx * 9);
          const ph = this.walkPhase;
          const s = Math.sin(ph), c = Math.cos(ph);
          const pass = POSES.walkPass || POSES.stance;
          if (s >= 0) mix('walkA', pass, 0.5 - 0.5 * c);
          else mix('walkB', pass, 0.5 + 0.5 * c);
          out.py += Math.abs(s) * 0.045;
          out.spx += Math.abs(s) * 0.04;
          speed = 24; break;
        }
        case 'crouch': set(f.blocking ? 'crouchBlock' : 'crouch'); out.spx += breathe * 0.3; speed = 16; break;
        case 'blockstun': set(f.crouching ? 'crouchBlock' : 'block'); tilt = -0.08; speed = 36; break;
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
        case 'jumpsquat': set('land'); speed = 32; break;
        case 'land': set('land'); out.py -= 0.02 * Math.max(0, 1 - (f.sf || 0) / 8); speed = 22; break;
        case 'air': set(f.vy > 0.02 ? 'jumpUp' : 'jumpDown'); speed = 12; break;
        case 'hitstun': {
          const hi = this.hitInfo;
          const heavy = !!(hi && hi.heavy) || f.comboHits >= 3;
          const low = (hi && hi.level === 'low') || false;
          const launch = !!(hi && hi.launch);
          if (launch) set('hitLaunch');
          else if (heavy) set(low ? 'hitLow' : 'hitHeavy');
          else set(low ? 'hitLow' : (f.comboHits % 2 ? 'hitHigh' : 'hitLow'));
          tilt = heavy ? -0.16 : -0.07;
          smear = heavy ? 0.35 : 0.15;
          speed = (f.sf || 0) < 3 ? 90 : 11;
          break;
        }
        case 'frozen': set('frozen'); speed = 60; break;
        case 'juggle': {
          const fall = Math.max(0, Math.min(1, -(f.vy || 0) / 0.14));
          mix('hitLaunch', 'lying', fall * 0.55);
          lie = Math.min(0.92, 0.28 + Math.min(1, f.sf / 20) * 0.3 + fall * 0.32);
          speed = 9; break;
        }
        case 'knockdown': case 'dead': {
          const k = Math.min(1, f.sf / 12);
          mix('tumble', 'lying', 0.6 + 0.4 * easeOutCubic(k));
          lie = 1; lift = f.sf < 12 ? Math.sin(k * Math.PI) * 0.11 : 0;
          speed = 13; break;
        }
        case 'getup': mix('lying', 'crouch', easeInOutCubic(f.sf / C.GETUP_FRAMES)); lie = 1 - easeOutCubic(f.sf / C.GETUP_FRAMES); speed = 18; break;
        case 'dodge': {
          set('dodge');
          const t = f.sf / C.DODGE_FRAMES;
          zoff = Math.sin(t * Math.PI) * 1.1 * (f.idx === 0 ? 1 : -1);
          smear = Math.sin(t * Math.PI) * 0.6;
          speed = 28; break;
        }
        case 'dizzy': set('dizzy'); tilt = Math.sin(time * 2.1) * 0.12; out.spz = Math.sin(time * 1.7) * 0.15; speed = 6; break;
        case 'win': { const ch = CHARACTERS[this.charId]; set(ch.winPose || 'winVarkhan'); if (ch.winLift) lift = ch.winLift + Math.sin(time * 2) * 0.06; speed = 6; break; }
        case 'throw': set(f.sf < 30 ? 'grab_s' : 'overhead_s'); speed = 20; break;
        case 'thrown': set('thrown'); lift = f.sf < 30 ? Math.min(0.5, f.sf * 0.03) : 0; speed = 16; break;
        default: set('stance');
      }
    }
    const air = st === 'air' || st === 'juggle' || st === 'thrown' || (f.y || 0) > 0.05;
    return { pose: out, lie, spin, zoff, lift, tilt, speed, air, plant: st !== 'walk', flip, smear };
  }

  update(f, match, time, dt) {
    // hit-stop: congela a pose (o relógio visual para com a simulação)
    const stopping = match && match.hitstop > 0 && (f.state === 'attack' || f.state === 'hitstun' || f.state === 'blockstun' || f.state === 'air');
    this.frozen = !!stopping;
    if (stopping) return this.cur;

    let t;
    if (this.override) t = this.override;
    else t = this.target(f, match, time);

    // transição entre estados: acelera o blend na entrada
    if (f.state !== this.lastState) {
      t.speed = Math.max(t.speed, 26);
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
    this.air = !!t.air; this.plant = t.plant !== false;
    if (this.hitInfo) this.hitInfo.t += dt;
    return this.cur;
  }
}
