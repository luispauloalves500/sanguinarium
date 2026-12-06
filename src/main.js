// Fluxo do jogo: menus -> seleção -> luta -> resultados. Loop fixo de 60 Hz com renderização independente.
import { setKeyBindings } from './ui/keylabels.js';
import { Match } from './combat/match.js';
import { CHARACTERS } from './combat/moves.js';
import { CpuController } from './ai/cpu.js';
import { GameView } from './render/view.js';
import { AudioSystem } from './audio/audio.js';
import { TrainingSession, DUMMY_MODES } from './combat/training.js';
import { InputDevices } from './input/devices.js';
import { Hud } from './ui/hud.js';
import { TouchControls } from './ui/touch.js';
import { Screens } from './ui/screens.js';
import { PerfGovernor } from './render/perf.js';
import { buildLadder, ENDINGS } from './modes/arcade.js';
import { preloadLilith } from './characters/lilith-glb.js';
import { preloadPestilus } from './characters/pestilus-glb.js';
import { preloadNymera } from './characters/nymera-glb.js';
import { preloadVarkhan } from './characters/varkhan-glb.js';

export const VERSION = '0.11.0';

const SIM_DT = 1 / 60;
const params = new URLSearchParams(location.search);
const isTouch = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches;
const DEFAULTS = { vol_master: 0.8, vol_music: 0.45, vol_sfx: 0.9, vol_voice: 0.8, vol_voices: 0.85, bloodLevel: '1', bloodPersist: '1', quality: 'auto', showFps: '0', reduceShake: '0', reduceFlash: '0', touchMode: 'auto', touchAlpha: '0', difficulty: 1, hazards: '1', keymap1: '', keymap2: '', padmap1: '', padmap2: '' };

class App {
  constructor() {
    this.settings = { ...DEFAULTS, ...this.loadSettings() };
    if (params.get('q')) this.settings.quality = params.get('q');
    this.errors = [];
    this.audio = new AudioSystem();
    this.applyAudio();
    this.devices = new InputDevices();
    { const dev = this.devices, sb = dev.setBindings.bind(dev); dev.setBindings = (b, p = 0) => { sb(b, p); setKeyBindings(dev.getBindings(0), dev.getBindings(1)); }; }
    for (const [k, p] of [['keymap1', 0], ['keymap2', 1]]) if (this.settings[k]) { try { this.devices.setBindings(JSON.parse(this.settings[k]), p); } catch (e) { /* mapa inválido: padrão */ } }
    for (const [k, p] of [['padmap1', 0], ['padmap2', 1]]) if (this.settings[k]) { try { this.devices.setPad(JSON.parse(this.settings[k]), p); } catch (e) { /* mapa inválido: padrão */ } }
    this.hud = new Hud();
    this.hud.reduceFlash = this.settings.reduceFlash === '1';
    this.bloodOpts = { intensity: +this.settings.bloodLevel, persist: this.settings.bloodPersist === '1' };
    const q = this.settings.quality === 'auto' ? (isTouch ? 'baixa' : 'media') : this.settings.quality;
    this.view = new GameView(document.getElementById('game'), {
      quality: q, blood: this.bloodOpts, reduceShake: this.settings.reduceShake === '1', preserve: params.has('debug'),
    }, this.audio, this.hud);
    this.view.showBoxes = params.has('boxes') || params.get('debug') === 'boxes';
    if (this.view.boxDebug) this.view.boxDebug.setEnabled(this.view.showBoxes);
    this.perf = new PerfGovernor(this.view, { enabled: this.settings.quality === 'auto', minScale: isTouch ? 0.5 : 0.6 });
    this.fpsEl = document.getElementById('fps');
    this.fpsEl.classList.toggle('hidden', this.settings.showFps !== '1');
    this.touch = new TouchControls(this.devices);
    this.touch.setAlpha(this.settings.touchAlpha === '1');
    document.body.classList.toggle('touch', this.touchEnabled());
    this.mode = 'cpu';
    this.state = 'menu';
    this.screens = new Screens(this);
    this.match = null; this.ctrl = [null, null]; this.script = {}; this.timeScale = 1; this.maxSteps = 4;
    this.devices.onKey((code) => this.onKey(code));
    window.addEventListener('pointerdown', () => this.audio.init(), { once: true });
    this.view.loadArena('coliseu');
    this.last = performance.now(); this.acc = 0; this.frames = 0;
    this.ready = this._boot();
  }
  async _boot() {
    const el = document.getElementById('loading');
    try {
      await Promise.all([preloadLilith(), preloadPestilus(), preloadNymera(), preloadVarkhan()]);
    } catch (e) {
      console.warn('[sanguinarium] modelo GLB indisponível, usando placeholder', e);
      this.errors.push(String(e && e.message || e));
    }
    if (el) el.classList.add('hidden');
    requestAnimationFrame((t) => this.loop(t));
  }
  loadSettings() { try { return JSON.parse(localStorage.getItem('sanguinarium.settings') || '{}'); } catch (e) { return {}; } }
  saveSettings() { try { localStorage.setItem('sanguinarium.settings', JSON.stringify(this.settings)); } catch (e) {} }
  touchEnabled() { return this.settings.touchMode === 'on' || (this.settings.touchMode === 'auto' && isTouch); }
  applyAudio() {
    const s = this.settings;
    Object.assign(this.audio.vol, { master: +s.vol_master, music: +s.vol_music, sfx: +s.vol_sfx, voice: +s.vol_voice, voices: +s.vol_voices || 0.85 });
    this.audio.applyVolumes();
  }
  setOption(k, v) {
    this.settings[k] = v; this.saveSettings();
    if (k.startsWith('vol_')) this.applyAudio();
    if (k === 'bloodLevel') this.bloodOpts.intensity = +v;
    if (k === 'bloodPersist') this.bloodOpts.persist = v === '1';
    if (k === 'reduceShake') this.view.cam.reduceShake = v === '1';
    if (k === 'reduceFlash') this.hud.reduceFlash = v === '1';
    if (k === 'touchMode') document.body.classList.toggle('touch', this.touchEnabled());
    if (k === 'touchAlpha') this.touch.setAlpha(v === '1');
    if (k === 'quality') setTimeout(() => location.reload(), 200);
    if (k === 'showFps') this.fpsEl.classList.toggle('hidden', v !== '1');
  }

  onKey(code) {
    this.audio.init();
    if (this.state === 'fight') {
      if (code === 'Escape') this.togglePause();
      else if (this.match && this.match.phase === 'matchEnd' && this.match.pf > 60 && ['Enter', 'KeyJ'].includes(code)) this.showResults();
      else if (this.training && this.match) this.trainingKey(code);
      return;
    }
    this.screens.key(code);
  }

  trainingKey(code) {
    const tr = this.training, m = this.match;
    if (code === 'KeyR') { tr.reset(m); this.hud.message('REINÍCIO', 'small', 30); }
    else if (code === 'KeyH') {
      tr.showBoxes = !tr.showBoxes; this.view.showBoxes = tr.showBoxes;
      if (this.view.boxDebug) this.view.boxDebug.setEnabled(tr.showBoxes);
      this.hud.message(tr.showBoxes ? 'CAIXAS LIGADAS' : 'CAIXAS DESLIGADAS', 'small', 30);
    }
    else if (code === 'KeyF') { tr.cycleDummy(); this.hud.message('BONECO: ' + ((DUMMY_MODES.find((d) => d.id === tr.dummy) || {}).name || tr.dummy), 'small', 40); }
    else if (code === 'KeyT') { tr.cycleMeter(); m.train = tr.config(); this.hud.message('ENERGIA: ' + tr.meter, 'small', 30); }
    else if (code === 'KeyG') { tr.toggleRecord(); this.hud.message(tr.recording ? 'GRAVANDO COMANDOS' : (tr.playback ? 'REPRODUÇÃO' : 'GRAVAÇÃO VAZIA'), 'small', 40); }
    else if (code === 'KeyY') { const c = tr.nextTrial(m); if (c) this.hud.message('DESAFIO: ' + c.name, 'small', 50); }
    else if (code === 'KeyV') { tr.cyclePractice(); tr.reset(m); this.hud.message('PRÁTICA: ' + tr.practice, 'small', 40); }
    else if (code === 'KeyB') { tr.autoBlock = !tr.autoBlock; this.hud.message(tr.autoBlock ? 'AUTO-DEFESA' : 'AUTO-DEFESA OFF', 'small', 30); }
  }
  async startMatch(cfg) {
    if (this.ready) await this.ready;
    this.cfg = cfg;
    const training = cfg.mode === 'training';
    this.devices.clearQueue();
    this.match = new Match({ p1: cfg.p1, p2: cfg.p2, arena: cfg.arena, training, hazards: params.get('hazards') ? params.get('hazards') !== '0' : this.settings.hazards !== '0' });
    this.ctrl = [cfg.cpu1 ? new CpuController(0, cfg.difficulty ?? 2, 77) : null, cfg.mode === 'cpu' || cfg.mode === 'arcade' || cfg.cpu2 ? new CpuController(1, cfg.difficulty ?? 1, Date.now() & 0xffff) : null];
    this.devices.twoPlayers = cfg.mode === 'versus';
    this.view.loadArena(cfg.arena);
    this.view.setFighters([cfg.p1, cfg.p2]);
    this.view.warmup();
    if (training) {
      this.training = new TrainingSession();
      this.training.attach(this.match);
      this.view.showBoxes = this.training.showBoxes;
      if (this.view.boxDebug) this.view.boxDebug.setEnabled(this.training.showBoxes);
    } else {
      this.training = null;
      this.view.showBoxes = this.view.showBoxes && !!(params.has('boxes') || params.get('debug') === 'boxes');
      if (this.view.boxDebug) this.view.boxDebug.setEnabled(!!this.view.showBoxes);
    }
    this.hud.setup(this.match); this.hud.show(true); this.hud.clearAnnounce();
    this.hud.showTraining(!!training);
    this.touch.show(this.touchEnabled());
    this.screens.show(null);
    this.state = 'fight'; this.resultShown = false; this.lastPhase = null; this.annFlags = {};
    this.acc = 0;
    this.audio.init(); this.audio.preloadClips(); this.audio.startMusic(cfg.arena);
  }
  previewArena(id) { this.view.loadArena(id); }
  // ---------------- modo Arcade: escada de lutas contra a CPU com final por personagem
  startArcade(charId, difficulty) {
    this.arcade = { char: charId, ladder: buildLadder(charId, difficulty), stage: 0, continues: 0 };
    this.arcadeFight();
  }
  arcadeFight() {
    const a = this.arcade, s = a.ladder[a.stage];
    this.startMatch({ p1: a.char, p2: s.p2, arena: s.arena, mode: 'arcade', difficulty: s.difficulty, arcadeStage: a.stage });
    this.hud.showStageName(`LUTA ${a.stage + 1}/${a.ladder.length} · ${s.title.toUpperCase()}`, 240);
  }
  showEnding() {
    const a = this.arcade; this.state = 'menu'; this.match = null; this.training = null; this.hud.show(false); this.hud.showTraining(false); this.touch.show(false);
    this.screens.ending(a.char, ENDINGS[a.char], a.continues);
    this.arcade = null;
  }
  togglePause() {
    if (this.state === 'fight') { this.state = 'paused'; this.screens.show('pause'); this.touch.show(false); }
    else if (this.state === 'paused') this.pauseAction('resume');
  }
  pauseAction(act) {
    if (act === 'resume') { this.state = 'fight'; this.devices.clearQueue(); this.screens.show(null); this.touch.show(this.touchEnabled()); }
    else if (act === 'restart') this.startMatch(this.cfg);
    else if (act === 'moves') { this.screens.prevForMoves = 'pause'; this.screens.show('moves'); this.screens.prevForMoves = 'pause'; this.screens.showMoves(this.cfg.p1); }
    else if (act === 'quit') this.toMenu();
  }
  resultAction(act) {
    if (act === 'next' && this.arcade) { this.arcade.stage++; this.arcadeFight(); return; }
    if (act === 'retry' && this.arcade) { this.arcade.continues++; this.arcadeFight(); return; }
    if (act === 'ending' && this.arcade) { this.showEnding(); return; }
    if (act !== 'rematch') this.arcade = null;
    if (act === 'rematch') this.startMatch(this.cfg);
    else if (act === 'reselect') { this.toMenu(); this.screens.openSelect(); }
    else this.toMenu();
  }
  toMenu() {
    this.arcade = null;
    this.state = 'menu'; this.match = null; this.training = null; this.hud.show(false); this.hud.showTraining(false); this.touch.show(false);
    this.screens.show('main'); this.audio.startMusic('menu');
  }
  showResults() {
    if (this.resultShown) return;
    this.resultShown = true; this.state = 'results'; this.touch.show(false);
    this.screens.results(this.match, this.arcade);
  }

  // anúncios conforme a fase da partida
  announcements(m) {
    const F = m.fighters;
    const key = m.phase + ':' + m.round;
    if (this.lastPhase !== key) {
      this.lastPhase = key;
      if (m.phase === 'intro') { this.hud.announce(`ROUND ${m.round}`, m.round === 1 ? `${F[0].ch.name} × ${F[1].ch.name}` : '', 60); this.audio.announce(m.round >= 3 ? 'Round final' : `Round ${m.round}`); }
      if (m.phase === 'ko') {
        const to = m.timer <= 0;
        this.hud.announce(to ? 'TEMPO!' : 'NOCAUTE', '', 90, !to); this.audio.announce(to ? 'Tempo!' : 'Nocaute!');
        const loser = to ? null : (m.koLoser >= 0 ? F[m.koLoser] : null);
        if (loser) this.audio.bark(loser.charId, 'defeat');
      }
      if (m.phase === 'roundEnd') {
        const w = m.koLoser >= 0 ? F[1 - m.koLoser] : null;
        const perfect = w && w.hp >= 1000;
        this.hud.announce(w ? `${w.ch.name.toUpperCase()} VENCE` : 'EMPATE', perfect ? 'PERFEITO' : 'o round', 100);
        if (w) {
          this.audio.bark(w.charId, 'victory');
          if (perfect) this.audio.announce('Perfeito!');
        } else this.audio.announce('Empate!');
      }
      if (m.phase === 'finish') { this.hud.announce('FINALIZE-O!', 'Sentença de Sangue disponível', 120, true); this.audio.announce('Finalize-o!'); }
      if (m.phase === 'fatality') this.hud.clearAnnounce();
      if (m.phase === 'matchEnd') {
        const r = m.result;
        if (r.fatality) { this.hud.announce('FATALIDADE', r.fatalityName || 'Sentença de Sangue', 240, true); this.audio.announce('Fatalidade!'); }
        else if (r.winner >= 0) { this.hud.announce(`${F[r.winner].ch.name.toUpperCase()} VENCE`, '', 200); this.audio.announce(`${F[r.winner].ch.name} vence`); this.audio.bark(F[r.winner].charId, 'victory'); }
        else { this.hud.announce('EMPATE', '', 200); this.audio.announce('Empate!'); }
      }
    }
    if (m.phase === 'intro' && m.pf >= 62 && !this.annFlags['lute' + m.round]) { this.annFlags['lute' + m.round] = true; this.hud.announce('LUTEM!', '', 50); this.audio.announce('Lutem!'); }
  }

  readInputs(m) {
    const bits = [0, 0];
    this.devices.beginStep();
    for (let i = 0; i < 2; i++) {
      if (this.script[i]) bits[i] = this.script[i](m.frame, m) | 0;
      else if (this.training && i === 1 && this.cfg && this.cfg.mode === 'training') bits[i] = 0;
      else if (this.ctrl[i]) bits[i] = this.ctrl[i].next(m);
      else if (i === 0 || this.cfg.mode === 'versus') bits[i] = this.devices.read(i);
    }
    if (this.training && this.cfg && this.cfg.mode === 'training') {
      bits[1] = this.training.next(m, bits) | 0;
      this.training.observe(m, bits);
    }
    return bits;
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    try {
      const rawDt = (now - this.last) / 1000;
      const dt = Math.min(0.1, rawDt); this.last = now; this.frames++;
      this.perf.tick(rawDt, this.state === 'fight');
      if (this.settings.showFps === '1' && this.frames % 15 === 0) this.fpsEl.textContent = `${Math.round(this.perf.fps)} qps · ${Math.round(this.view.resScale * 100)}%`;
      if (this.state === 'fight' && this.match) {
        const m = this.match;
        let speed = this.timeScale;
        if (m.phase === 'ko' && m.pf < 70) speed *= 0.35; // câmera lenta no nocaute
        this.acc += dt * speed;
        let steps = 0;
        while (this.acc >= SIM_DT && steps < this.maxSteps * Math.max(1, this.timeScale)) {
          m.step(this.readInputs(m));
          this.acc -= SIM_DT; steps++;
          this.announcements(m);
        }
        if (steps >= this.maxSteps * Math.max(1, this.timeScale)) this.acc = Math.min(this.acc, SIM_DT * 2); // não descarta o atraso inteiro
        this.hud.update(m, steps);
        if (this.training) this.hud.updateTraining(this.training, m);
        this.hud.el.classList.toggle('cine', m.phase === 'fatality' || (m.phase === 'matchEnd' && !!m.result.fatality));
        this.view.update(m, dt, m.drainEvents());
        if (m.phase === 'matchEnd' && m.pf > (m.result.fatality ? 240 : 200)) this.showResults();
      } else if (this.state === 'paused' && this.match) {
        this.view.update(this.match, 0.0001, []);
      } else if (this.state === 'results' && this.match) {
        this.view.update(this.match, dt, []);
      } else {
        const sc = this.screens;
        const ids = sc.cur === 'select' || sc.cur === 'arena' ? sc.sel.map((i) => Object.keys(CHARACTERS)[i]) : ['varkhan', 'lilith'];
        const poses = sc.cur === 'select' || sc.cur === 'arena' ? sc.ready.map((r, i) => (r ? (CHARACTERS[ids[i]].winPose || 'winVarkhan') : 'stance')) : ['stance', 'stance'];
        this.view.showroom(ids, dt, poses);
      }
    } catch (e) {
      this.errors.push(String(e && e.stack || e));
      console.error(e);
    }
  }
}

const app = new App();
// API de depuração/testes automatizados (sem efeito no jogo normal)
window.SANG = {
  app, version: VERSION,
  get match() { return app.match; },
  start: (cfg) => app.startMatch({ p1: 'varkhan', p2: 'lilith', arena: 'coliseu', mode: 'cpu', difficulty: 1, ...cfg }),
  state: () => {
    const m = app.match;
    return {
      app: app.state, screen: app.screens.cur, errors: app.errors.slice(),
      match: m && { phase: m.phase, pf: m.pf, round: m.round, timer: m.timer, frame: m.frame, result: m.result,
        fighters: m.fighters.map((f) => ({ char: f.charId, hp: f.hp, wins: f.wins, meter: f.meter, state: f.state, x: +f.x.toFixed(2), combo: f.stats.maxCombo, hits: f.stats.hits })) },
      hudText: app.hud.lastText.slice(-12), audio: app.audio.log.slice(-20), decals: app.view.blood.decals.active,
    };
  },
  debug: {
    setHp: (i, hp) => { app.match.fighters[i].hp = hp; },
    setWins: (i, n) => { app.match.fighters[i].wins = n; },
    setMeter: (i, v) => { app.match.fighters[i].meter = v; },
    setFury: (i, v) => { app.match.fighters[i].fury = v; },
    setBoxes: (on) => { app.view.showBoxes = !!on; if (app.view.boxDebug) app.view.boxDebug.setEnabled(!!on); },
    get boxes() { return !!app.view.showBoxes; },
  },
};
window.addEventListener('error', (e) => app.errors.push(String(e.message)));
window.addEventListener('unhandledrejection', (e) => app.errors.push(String(e.reason)));
