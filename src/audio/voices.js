// Vocalizações procedurais dos 12 lutadores (Web Audio: formantes, ruído filtrado, estilo por personagem).
// Sem amostras de terceiros. Variação aleatória e limite de vozes simultâneas.

export const MAX_FIGHTER_VOICES = 3;

// pitch = F0 aproximado (Hz), mass escala gravidade, formant desloca ressonâncias.
export const VOICE_PROFILES = {
  varkhan:   { sex: 'm', mass: 1.15, pitch: 100, formant: 0.92, style: 'grit' },
  lilith:    { sex: 'f', mass: 0.82, pitch: 215, formant: 1.14, style: 'silk' },
  kazuro:    { sex: 'm', mass: 0.95, pitch: 140, formant: 1.02, style: 'sharp' },
  brakkor:   { sex: 'm', mass: 1.38, pitch: 72,  formant: 0.80, style: 'brute' },
  nymera:    { sex: 'f', mass: 0.78, pitch: 235, formant: 1.20, style: 'ice' },
  pestilus:  { sex: 'm', mass: 0.90, pitch: 148, formant: 0.96, style: 'wet' },
  rx99:      { sex: 'n', mass: 1.10, pitch: 118, formant: 0.90, style: 'robot' },
  fenrakk:   { sex: 'm', mass: 1.30, pitch: 78,  formant: 0.76, style: 'growl' },
  azrael:    { sex: 'm', mass: 0.96, pitch: 155, formant: 1.08, style: 'holy' },
  seraphis:  { sex: 'f', mass: 0.84, pitch: 250, formant: 1.22, style: 'hiss' },
  dullahan:  { sex: 'm', mass: 1.05, pitch: 88,  formant: 0.86, style: 'spectral' },
  magnus:    { sex: 'm', mass: 1.42, pitch: 64,  formant: 0.78, style: 'brute' },
};

const KIND = {
  attack:  { dur: [0.16, 0.32], slide: 1.25, gain: 0.55, noise: 0.22 },
  hurt:    { dur: [0.10, 0.22], slide: 0.72, gain: 0.48, noise: 0.28 },
  defeat:  { dur: [0.55, 0.85], slide: 0.48, gain: 0.62, noise: 0.32 },
  victory: { dur: [0.35, 0.70], slide: 1.15, gain: 0.58, noise: 0.18 },
};

function rrange(a, b) { return a + Math.random() * (b - a); }
function jitter(v, amt = 0.08) { return v * (1 + (Math.random() * 2 - 1) * amt); }

function waveshaper(ctx, amount = 2.4) {
  const n = 256, c = new Float32Array(n), k = amount;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  const s = ctx.createWaveShaper(); s.curve = c; s.oversample = '2x'; return s;
}

function formant(ctx, freq, q) {
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = Math.max(80, freq); f.Q.value = q; return f;
}

export class FighterVoices {
  constructor(audio) {
    this.audio = audio;
    this.slots = [];
  }

  get ok() { return this.audio && this.audio.ok && this.audio.voices; }

  bark(charId, kind, o = {}) {
    if (!this.ok) return;
    const p = VOICE_PROFILES[charId] || VOICE_PROFILES.varkhan;
    const k = KIND[kind] || KIND.hurt;
    const vol = (this.audio.vol.voices ?? 0.85) * (this.audio.vol.master ?? 1);
    if (vol <= 0.001) return;
    this._cap();
    const ctx = this.audio.ctx, t0 = ctx.currentTime + (o.when || 0);
    const dur = rrange(k.dur[0], k.dur[1]) * (o.heavy ? 1.25 : 1) * (kind === 'defeat' ? 1 : 1);
    const f0 = jitter(p.pitch / Math.sqrt(p.mass) * (o.heavy ? 0.9 : 1), 0.1);
    const f1 = Math.max(45, f0 * k.slide * jitter(1, 0.08));
    const g0 = k.gain * vol * (o.gain || 1) * jitter(1, 0.12);

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.exponentialRampToValueAtTime(Math.max(0.001, g0), t0 + 0.02);
    if (kind === 'victory') {
      // risada / exclamação: dois pulsos
      out.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.45);
      out.gain.exponentialRampToValueAtTime(Math.max(0.001, g0 * 0.85), t0 + dur * 0.55);
    }
    out.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

    const chain = this._style(ctx, p, kind, t0, dur, f0, f1, k, out);
    out.connect(this.audio.voices);

    const stopAt = t0 + dur + 0.08;
    this.slots.push({ t: stopAt, stop: () => { try { chain.stop(); out.disconnect(); } catch (e) {} } });
    // victory da Lilith/Nymera/Seraphis: um sibilo extra; Fenrakk rosnado já no estilo
    if (kind === 'victory' && (p.style === 'hiss' || p.style === 'silk' || p.style === 'ice')) {
      this._hissBurst(ctx, t0 + dur * 0.15, dur * 0.5, p, g0 * 0.4, out);
    }
  }

  _cap() {
    const now = this.audio.ctx.currentTime;
    this.slots = this.slots.filter((s) => s.t > now);
    while (this.slots.length >= MAX_FIGHTER_VOICES) {
      const s = this.slots.shift();
      try { s.stop(); } catch (e) {}
    }
  }

  _style(ctx, p, kind, t0, dur, f0, f1, k, out) {
    const oscType = p.style === 'robot' ? 'square' : (p.style === 'sharp' || p.style === 'holy' ? 'triangle' : 'sawtooth');
    const osc = ctx.createOscillator(); osc.type = oscType;
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);

    // formantes F1/F2 aproximados por sexo e massa
    const fA = (p.sex === 'f' ? 550 : 450) * p.formant * jitter(1, 0.06);
    const fB = (p.sex === 'f' ? 1650 : 1250) * p.formant * jitter(1, 0.06);
    const a = formant(ctx, fA, 6), b = formant(ctx, fB, 8);
    const mix = ctx.createGain(); mix.gain.value = 0.7;

    let head = osc;
    if (p.style === 'grit' || p.style === 'brute' || p.style === 'growl' || p.style === 'wet') {
      const sh = waveshaper(ctx, p.style === 'growl' ? 4.2 : 2.6);
      osc.connect(sh); head = sh;
    }
    head.connect(a); head.connect(b); a.connect(mix); b.connect(mix);

    // ruído (sopro / rosnado / sibilo)
    const noiseGain = k.noise * (p.style === 'hiss' || p.style === 'growl' ? 1.8 : p.style === 'robot' ? 0.35 : 1);
    if (this.audio.noiseBuf && noiseGain > 0.02) {
      const src = ctx.createBufferSource(); src.buffer = this.audio.noiseBuf;
      const nf = ctx.createBiquadFilter();
      nf.type = p.style === 'hiss' ? 'bandpass' : (p.style === 'ice' ? 'highpass' : 'lowpass');
      nf.frequency.value = p.style === 'hiss' ? 4200 : (p.style === 'ice' ? 2400 : (p.style === 'growl' ? 500 : 1400));
      nf.Q.value = p.style === 'hiss' ? 1.4 : 0.8;
      const ng = ctx.createGain(); ng.gain.setValueAtTime(noiseGain, t0); ng.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(nf); nf.connect(ng); ng.connect(mix);
      src.start(t0, Math.random() * 0.4); src.stop(t0 + dur + 0.05);
    }

    if (p.style === 'robot') {
      const ring = ctx.createOscillator(); ring.type = 'square'; ring.frequency.value = 42 + Math.random() * 8;
      const rg = ctx.createGain(); rg.gain.value = 0.4;
      ring.connect(rg); rg.connect(mix.gain);
      const bit = ctx.createBiquadFilter(); bit.type = 'lowshelf'; bit.frequency.value = 800; bit.gain.value = 4;
      mix.connect(bit); bit.connect(out);
      ring.start(t0); ring.stop(t0 + dur + 0.05);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
      return { stop() { try { osc.stop(); ring.stop(); } catch (e) {} } };
    }

    if (p.style === 'spectral') {
      const delay = ctx.createDelay(); delay.delayTime.value = 0.14;
      const fb = ctx.createGain(); fb.gain.value = 0.45;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 600;
      mix.connect(out);
      mix.connect(hp); hp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(out);
      osc.start(t0); osc.stop(t0 + dur + 0.2);
      return { stop() { try { osc.stop(); } catch (e) {} } };
    }

    if (p.style === 'holy') {
      const o2 = ctx.createOscillator(); o2.type = 'sine';
      o2.frequency.setValueAtTime(f0 * 2.01, t0);
      o2.frequency.exponentialRampToValueAtTime(Math.max(80, f1 * 2.01), t0 + dur);
      const g2 = ctx.createGain(); g2.gain.value = 0.22;
      o2.connect(g2); g2.connect(out);
      o2.start(t0); o2.stop(t0 + dur + 0.05);
      mix.connect(out);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
      return { stop() { try { osc.stop(); o2.stop(); } catch (e) {} } };
    }

    mix.connect(out);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
    return { stop() { try { osc.stop(); } catch (e) {} } };
  }

  _hissBurst(ctx, t0, dur, p, gain, dest) {
    if (!this.audio.noiseBuf) return;
    const src = ctx.createBufferSource(); src.buffer = this.audio.noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 5000 * p.formant; f.Q.value = 2;
    const g = ctx.createGain(); g.gain.setValueAtTime(Math.max(0.001, gain), t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
  }
}

export const FIGHTER_IDS = Object.keys(VOICE_PROFILES);
