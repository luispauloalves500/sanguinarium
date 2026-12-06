// Sessão de treinamento avançado (lógica pura, sem render).
import * as C from '../core/constants.js';
import { BTN } from './input.js';
import { CHARACTERS, moveFrameData, getMove } from './moves.js';
import { CpuController } from '../ai/cpu.js';

export const DUMMY_MODES = [
  { id: 'idle', name: 'Parado' },
  { id: 'block', name: 'Defesa em pé' },
  { id: 'crouchBlock', name: 'Defesa baixa' },
  { id: 'aggro', name: 'Agressivo' },
  { id: 'defense', name: 'Defensivo' },
  { id: 'jump', name: 'Pulo' },
];

export const METER_MODES = [
  { id: 'full', name: 'Energia cheia' },
  { id: 'empty', name: 'Energia vazia' },
  { id: 'hold', name: 'Manter energia' },
];

const BTN_LABEL = { 1: '↑', 2: '↓', 4: '←', 8: '→', 16: 'SR', 32: 'SF', 64: 'CR', 128: 'CF', 256: 'DEF', 512: 'AGR', 1024: 'ESQ', 2048: 'ESP' };
const BTN_MASKS = [2048, 1024, 512, 256, 128, 64, 32, 16, 1, 2, 4, 8];

export function formatBits(bits) {
  const parts = [];
  for (const b of BTN_MASKS) if (bits & b) parts.push(BTN_LABEL[b]);
  return parts.length ? parts.join('') : '·';
}

export class TrainingSession {
  constructor() {
    this.dummy = 'idle';
    this.autoBlock = false;
    this.showBoxes = true;
    this.meter = 'full';
    this.history = [];
    this.recordBuf = [];
    this.recording = false;
    this.playback = null; // { clips: number[], i }
    this.cpu = null;
    this.trialIndex = 0;
    this.trialHits = [];
    this.trialDone = false;
    this.practice = 'combat'; // combat | super | fatality
    this.lastReset = 0;
  }

  attach(match) {
    match.train = this.config();
    if (match.phase === 'intro') { match.pf = C.INTRO_FRAMES; match.setPhase('fight'); }
  }

  config() { return { meter: this.meter, practice: this.practice }; }

  setDummy(id) {
    if (!DUMMY_MODES.some((d) => d.id === id)) return;
    this.dummy = id;
    this.cpu = (id === 'aggro' || id === 'defense') ? new CpuController(1, id === 'aggro' ? 3 : 1, 901) : null;
  }

  cycleDummy(dir = 1) {
    const i = DUMMY_MODES.findIndex((d) => d.id === this.dummy);
    this.setDummy(DUMMY_MODES[(i + dir + DUMMY_MODES.length) % DUMMY_MODES.length].id);
  }

  cycleMeter() {
    const i = METER_MODES.findIndex((m) => m.id === this.meter);
    this.meter = METER_MODES[(i + 1) % METER_MODES.length].id;
  }

  cyclePractice() {
    this.practice = this.practice === 'combat' ? 'super' : this.practice === 'super' ? 'fatality' : 'combat';
  }

  reset(match) {
    if (!match) return;
    const [a, b] = match.fighters;
    for (const f of match.fighters) {
      Object.assign(f, {
        y: 0, vx: 0, vy: 0, pushV: 0, hp: C.MAX_HP, state: 'idle', sf: 0, move: null, mf: 0,
        hitstun: 0, blockstun: 0, frozen: 0, kdTimer: 0, invuln: 0, hidden: false,
        crouching: false, blocking: false, airborne: false, airUsed: false,
        juggle: 0, juggleProt: false, comboHits: 0, comboDmg: 0, wallUsed: false,
        poison: 0, furyActive: 0,
      });
      f.inp.reset(); f.used = -1;
    }
    a.x = -C.START_GAP; b.x = C.START_GAP; a.facing = 1; b.facing = -1;
    match.projectiles = []; match.cine = null; match.hitstop = 0;
    if (this.practice === 'super' || this.meter === 'full') {
      a.meter = C.METER_MAX; b.meter = C.METER_MAX;
    } else if (this.meter === 'empty') { a.meter = 0; b.meter = 0; }
    if (this.practice === 'fatality') {
      b.hp = 1; a.wins = C.ROUNDS_TO_WIN - 1; a.meter = C.METER_MAX;
    }
    if (match.phase !== 'fight' && match.phase !== 'finish') match.setPhase('fight');
    this.trialHits = []; this.trialDone = false;
    this.lastReset = match.frame;
    match.train = this.config();
    match.emit({ type: 'trainReset' });
  }

  startRecord() {
    this.recording = true; this.recordBuf = []; this.playback = null;
  }
  stopRecord() {
    this.recording = false;
    if (this.recordBuf.length > 8) this.playback = { clips: this.recordBuf.slice(), i: 0 };
    this.recordBuf = [];
  }
  toggleRecord() { if (this.recording) this.stopRecord(); else this.startRecord(); }
  clearPlayback() { this.playback = null; this.recording = false; this.recordBuf = []; }

  nextTrial(match) {
    const ch = match && match.fighters[0] && match.fighters[0].ch;
    if (!ch || !ch.combos.length) return null;
    this.trialIndex = (this.trialIndex + 1) % ch.combos.length;
    this.trialHits = []; this.trialDone = false;
    return ch.combos[this.trialIndex];
  }
  currentTrial(match) {
    const ch = match && match.fighters[0] && match.fighters[0].ch;
    return ch && ch.combos[this.trialIndex] || null;
  }

  observe(match, bits) {
    const p1 = bits[0] | 0;
    if (p1) this.history.push({ f: match.frame, bits: p1, label: formatBits(p1) });
    if (this.history.length > 24) this.history.splice(0, this.history.length - 24);
    if (this.recording) this.recordBuf.push(p1);
    const trial = this.currentTrial(match);
    const mv = match.fighters[0].move;
    if (trial && mv && !this.trialDone) {
      const want = trial.seq[this.trialHits.length];
      if (want && mv.id === want && (this.trialHits.length === 0 || this.trialHits[this.trialHits.length - 1] !== mv.id || match.fighters[0].mf <= 1)) {
        if (this.trialHits[this.trialHits.length - 1] !== mv.id || match.fighters[0].mf === 1) this.trialHits.push(mv.id);
      }
      if (this.trialHits.length >= trial.seq.length) this.trialDone = true;
    }
    if (match.fighters[0].comboHits === 0 && match.fighters[0].state === 'idle' && !this.trialDone) {
      // solta o progresso se o combo quebrar e ainda não completou
      if (this.trialHits.length && !mv) this.trialHits = [];
    }
  }

  next(match, p1bits) {
    match.train = this.config();
    if (this.playback) {
      const b = this.playback.clips[this.playback.i] | 0;
      this.playback.i = (this.playback.i + 1) % this.playback.clips.length;
      return this.mirrorBits(b, match);
    }
    if (this.autoBlock || this.dummy === 'block' || this.dummy === 'crouchBlock') {
      const blk = this.blockBits(match, this.dummy === 'crouchBlock' || this.autoBlock);
      if (this.dummy === 'block') return BTN.block;
      if (this.dummy === 'crouchBlock') return BTN.block | BTN.down;
      if (this.autoBlock && blk) return blk;
    }
    if (this.dummy === 'idle') return 0;
    if (this.dummy === 'jump') return (match.frame % 90 < 4) ? BTN.up : 0;
    if (this.cpu) return this.cpu.next(match) | 0;
    if (this.dummy === 'defense') {
      const d = match.fighters[1];
      return BTN.block | (d.facing > 0 ? BTN.left : BTN.right);
    }
    return 0;
  }

  // bloqueia o nível do golpe visível (não lê a fila de comandos do jogador)
  blockBits(match, allowLow = true) {
    const att = match.fighters[0], def = match.fighters[1];
    const m = att.move;
    if (!m || !m.hits || !m.hits.length) return 0;
    const upcoming = m.hits.find((h) => att.mf <= h.f1) || m.hits[0];
    if (upcoming.level === 'low' && allowLow) return BTN.block | BTN.down;
    if (upcoming.level === 'overhead') return BTN.block;
    return BTN.block | (def.crouching && allowLow && upcoming.level !== 'overhead' ? BTN.down : 0);
  }

  // reproduz a fita gravada do P1 no boneco (inverte frente/trás)
  mirrorBits(bits, match) {
    const left = BTN.left, right = BTN.right;
    const h = (bits & left) && !(bits & right) ? -1 : (bits & right) && !(bits & left) ? 1 : 0;
    let out = bits & ~(left | right);
    const face = match.fighters[1].facing; // -1 se olha para a esquerda
    // P1 gravado olhando para a direita: → era frente. No P2, frente é ←.
    if (h === 1) out |= face > 0 ? right : left;
    else if (h === -1) out |= face > 0 ? left : right;
    return out;
  }

  frameInfo(match) {
    const f = match.fighters[0];
    if (!f.move) return null;
    const fd = moveFrameData(f.move);
    return { id: f.move.id, name: f.move.name, mf: f.mf, frames: f.move.frames, startup: fd.startup, advHit: fd.advHit, advBlock: fd.advBlock, connected: f.connected, hitConfirm: !!f.hitConfirm };
  }
}

export { getMove, CHARACTERS };
