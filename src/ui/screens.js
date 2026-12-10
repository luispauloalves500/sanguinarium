// Telas de menu (DOM): principal, seleção de lutador/arena, opções, lista de golpes, pausa e resultados.
import { CHARACTERS, ARENAS, moveFrameData } from '../combat/moves.js';
import { DIFFICULTIES } from '../ai/cpu.js';
import { ACTIONS, ACTION_LABEL, keyName, PAD_ACTIONS, padName } from '../input/devices.js';
import { buildLadder } from '../modes/arcade.js';
import { relabel as RL, keyFor } from './keylabels.js';
const $ = (id) => document.getElementById(id);
const IDS = Object.keys(CHARACTERS);
const BTN_LABEL = { lp: 'J', hp: 'K', lk: 'U', hk: 'I' };
const NORMAL_LABEL = { lp: 'J', lp2: 'J (após J)', lk2: 'U (após U)', hp: 'K', lk: 'U', hk: 'I', clp: '↓ + J', chp: '↓ + K', clk: '↓ + U', chk: '↓ + I', jlp: 'no ar + J', jhp: 'no ar + K', jlk: 'no ar + U', jhk: 'no ar + I',
  flp: '→ + J', fhp: '→ + K', flk: '→ + U', fhk: '→ + I', blp: '← + J', bhp: '← + K', blk: '← + U', bhk: '← + I',
  jfhp: 'no ar + → + K', jflp: 'no ar + → + J', jdhk: 'no ar + ↓ + I', jdhp: 'no ar + ↓ + K', getup_atk: 'ao levantar' };
const LEVEL = { high: 'Alto', mid: 'Médio', low: 'Baixo', overhead: 'Por cima', unblockable: 'Imbloqueável' };

export class Screens {
  constructor(app) {
    this.app = app; this.cur = 'title'; this.prev = 'main'; this.focus = 0;
    this.sel = [0, 1]; this.ready = [false, false]; this.arenaSel = 0; this.diff = app.settings.difficulty;
    this.buildArenaList(); this.buildOptions();
    document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => this.back(b.dataset.back)));
    $('mainMenu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) this.mainAction(b.dataset.act); });
    $('pauseMenu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) app.pauseAction(b.dataset.act); });
    $('endMenu').addEventListener('click', () => app.toMenu());
    this.kmWho = 'k0';
    $('keymapWho').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { this.app.devices.cancelPadCapture(); this.app.devices.capture = null; this.kmWho = b.dataset.w; this.kmNote = ''; this.buildKeymap(); }));
    $('keymapReset').addEventListener('click', () => {
      const dev = app.devices, p = +this.kmWho[1];
      if (this.kmWho[0] === 'k') { dev.setBindings(null, p); app.setOption(p ? 'keymap2' : 'keymap1', ''); }
      else { dev.setPad(null, p); app.setOption(p ? 'padmap2' : 'padmap1', ''); }
      this.kmNote = 'Padrão restaurado.'; this.buildKeymap();
    });
    $('resultMenu').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) app.resultAction(b.dataset.act); });
    $('scr-title').addEventListener('click', () => this.titleGo()); // click (não pointerdown) para o toque não atravessar para o menu
    $('moveTabs').innerHTML = IDS.map((id) => `<button data-ch="${id}">${CHARACTERS[id].name}</button>`).join('') + '<button data-ch="controls">Controles</button>';
    document.querySelectorAll('#scr-moves .tabs button').forEach((b) => b.addEventListener('click', () => this.showMoves(b.dataset.ch)));
    $('diffPrev').addEventListener('click', () => this.setDiff(-1)); $('diffNext').addEventListener('click', () => this.setDiff(1));
    $('pauseBtn').addEventListener('click', () => app.togglePause());
    this.setDiff(0);
  }
  show(name) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.add('hidden'));
    if (name) $('scr-' + name).classList.remove('hidden');
    if (name && name !== 'moves') this.prevForMoves = name;
    this.cur = name; this.focus = 0; this.refreshFocus();
    this.app.audio.play('ui', { alt: true });
  }
  titleGo() { if (this.cur !== 'title') return; this.app.audio.init(); this.app.audio.startMusic('menu'); this.show('main'); }
  back(where) {
    if (where === 'prev') where = this.prevForMoves === 'moves' ? 'main' : this.prevForMoves || 'main';
    if (where === 'pause') { this.show('pause'); return; }
    this.show(where);
  }
  menuButtons() {
    const s = $('scr-' + this.cur);
    return s ? [...s.querySelectorAll('nav.menu button')] : [];
  }
  refreshFocus() { const bs = this.menuButtons(); bs.forEach((b, i) => b.classList.toggle('sel', i === this.focus)); }
  // navegação por teclado
  key(code) {
    const app = this.app;
    if (this.cur === 'title') { if (['Enter', 'KeyJ', 'Space', 'NumpadEnter'].includes(code)) this.titleGo(); return; }
    if (this.cur === 'select') return this.selectKey(code);
    if (this.cur === 'arena') return this.arenaKey(code);
    const bs = this.menuButtons();
    if (['KeyW', 'ArrowUp'].includes(code)) { this.focus = (this.focus + bs.length - 1) % Math.max(1, bs.length); this.refreshFocus(); app.audio.play('ui'); }
    else if (['KeyS', 'ArrowDown'].includes(code)) { this.focus = (this.focus + 1) % Math.max(1, bs.length); this.refreshFocus(); app.audio.play('ui'); }
    else if (['Enter', 'KeyJ', 'NumpadEnter'].includes(code)) { if (bs[this.focus]) bs[this.focus].click(); }
    else if (code === 'Escape' || code === 'KeyK') {
      if (this.cur === 'pause') app.pauseAction('resume');
      else if (this.cur === 'moves') this.back('prev');
      else if (['options', 'credits'].includes(this.cur)) this.back('main');
    }
  }
  mainAction(act) {
    const app = this.app;
    app.audio.play('confirm');
    if (act === 'cpu' || act === 'versus' || act === 'training' || act === 'arcade') { app.mode = act; this.openSelect(); }
    else if (act === 'moves') { this.show('moves'); this.showMoves(IDS[this.sel[0]] || IDS[0]); }
    else if (act === 'options') this.show('options');
    else if (act === 'credits') this.show('credits');
  }
  // ---------------- seleção de lutadores
  openSelect() {
    this.ready = [false, this.app.mode !== 'versus' ? false : false];
    this.show('select');
    $('diffRow').classList.toggle('hidden', this.app.mode !== 'cpu' && this.app.mode !== 'arcade');
    this.renderPicks();
  }
  renderPicks() {
    const mode = this.app.mode;
    for (let p = 0; p < 2; p++) {
      const el = $('pick' + (p + 1));
      if (mode === 'arcade' && p === 1) {
        const lad = buildLadder(IDS[this.sel[0]], this.diff);
        el.innerHTML = `<h4>ESCADA ARCADE</h4><ol class="ladder">${lad.map((s, i) => `<li><b>Luta ${i + 1}</b> · ${s.title} · ${ARENAS[s.arena].name} · ${DIFFICULTIES[s.difficulty]}</li>`).join('')}</ol><div class="bio">Vença as ${lad.length} lutas para ver o final de ${CHARACTERS[IDS[this.sel[0]]].name}. Perder permite continuar a mesma luta.</div>`;
        el.classList.remove('ready');
        continue;
      }
      const label = p === 0 ? 'JOGADOR 1' : mode === 'versus' ? 'JOGADOR 2' : mode === 'training' ? 'BONECO DE TREINO' : 'CPU';
      const ch = CHARACTERS[IDS[this.sel[p]]];
      el.innerHTML = `<h4>${label}${this.ready[p] ? ' — PRONTO' : ''}</h4><div class="cards">${IDS.map((id, i) => `<div class="card ${i === this.sel[p] ? 'sel' : ''}" data-p="${p}" data-i="${i}"><div class="emb">${CHARACTERS[id].name[0]}</div><div class="nm">${CHARACTERS[id].name.toUpperCase()}</div><div class="tt">${CHARACTERS[id].title}</div></div>`).join('')}</div><div class="bio">${ch.bio}</div><button class="ok" data-p="${p}">${this.ready[p] ? 'Cancelar' : 'Confirmar'}</button>`;
      el.classList.toggle('ready', this.ready[p]);
    }
    document.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => { const p = +c.dataset.p; if (this.canPick(p)) { this.sel[p] = +c.dataset.i; this.ready[p] = false; this.app.audio.play('ui'); this.renderPicks(); } }));
    document.querySelectorAll('.pick .ok').forEach((b) => b.addEventListener('click', () => this.confirmPick(+b.dataset.p)));
  }
  canPick(p) { return p === 0 || this.app.mode === 'versus' || this.ready[0]; }
  confirmPick(p) {
    if (this.app.mode === 'arcade') {
      if (p !== 0) return;
      this.ready[0] = true; this.app.audio.play('confirm'); this.renderPicks();
      setTimeout(() => this.app.startArcade(IDS[this.sel[0]], this.diff), 250);
      return;
    }
    if (!this.canPick(p)) return;
    this.ready[p] = !this.ready[p];
    this.app.audio.play(this.ready[p] ? 'confirm' : 'ui');
    this.renderPicks();
    if (this.ready[0] && this.ready[1]) setTimeout(() => { this.show('arena'); this.renderArenas(); }, 250);
  }
  selectKey(code) {
    const m = { KeyA: [0, -1], KeyD: [0, 1], ArrowLeft: [this.app.mode === 'versus' ? 1 : this.ready[0] ? 1 : 0, -1], ArrowRight: [this.app.mode === 'versus' ? 1 : this.ready[0] ? 1 : 0, 1] };
    if (m[code]) {
      let [p, d] = m[code];
      if (p === 0 && this.ready[0] && this.app.mode !== 'versus') p = 1;
      if (this.ready[p]) return;
      this.sel[p] = (this.sel[p] + d + IDS.length) % IDS.length; this.app.audio.play('ui'); this.renderPicks();
    } else if (code === 'KeyJ' || (code === 'Enter' && this.app.mode !== 'versus')) {
      this.confirmPick(this.ready[0] && this.app.mode !== 'versus' ? 1 : 0);
    } else if (['Numpad1', 'Insert', 'Enter', 'NumpadEnter'].includes(code)) this.confirmPick(1);
    else if (code === 'Escape') this.back('main');
  }
  setDiff(d) { this.diff = Math.max(0, Math.min(4, this.diff + d)); $('diffName').textContent = DIFFICULTIES[this.diff]; this.app.settings.difficulty = this.diff; this.app.saveSettings(); if (this.cur === 'select' && this.app.mode === 'arcade') this.renderPicks(); }
  // ---------------- arenas
  buildArenaList() {
    const sw = { coliseu: 'linear-gradient(#3a0505, #8a2a10 60%, #4a2a1e)', catedral: 'linear-gradient(#0a0618, #3a2a5a 50%, #1d1a20)', templo: 'linear-gradient(#0b0610, #6a0c0c 45%, #2a1a12)', forja: 'linear-gradient(#0c0402, #b03a08 55%, #26211f)', manicomio: 'linear-gradient(#0c0c10, #2a2430 55%, #16141c)', navio: 'linear-gradient(#0a1020, #3a2030 50%, #1a3048)', laboratorio: 'linear-gradient(#061018, #30e0ff 70%, #0c1c24)', cemiterio_congelado: 'linear-gradient(#0a1420, #c8e0f0 65%, #1a3048)', tumba: 'linear-gradient(#1a1008, #c8a050 60%, #3a2410)', floresta: 'linear-gradient(#0a0610, #c02020 45%, #2a0818)', castelo: 'linear-gradient(#08060c, #2a2030 55%, #c8a048)', trono: 'linear-gradient(#100018, #a040ff 55%, #2a0830)' };
    $('arenaList').innerHTML = Object.values(ARENAS).map((a, i) => `<div class="arena" data-i="${i}"><div class="sw" style="background:${sw[a.id]}"></div><h4>${a.name.toUpperCase()}</h4><p>${a.desc}</p></div>`).join('');
    $('arenaList').querySelectorAll('.arena').forEach((el) => el.addEventListener('click', () => { const i = +el.dataset.i; if (i === this.arenaSel) this.goFight(); else { this.arenaSel = i; this.renderArenas(); } }));
  }
  renderArenas() { $('arenaList').querySelectorAll('.arena').forEach((el, i) => el.classList.toggle('sel', i === this.arenaSel)); this.app.previewArena(Object.keys(ARENAS)[this.arenaSel]); }
  arenaKey(code) {
    const n = Object.keys(ARENAS).length;
    if (['KeyA', 'ArrowLeft', 'KeyW', 'ArrowUp'].includes(code)) { this.arenaSel = (this.arenaSel + n - 1) % n; this.renderArenas(); this.app.audio.play('ui'); }
    else if (['KeyD', 'ArrowRight', 'KeyS', 'ArrowDown'].includes(code)) { this.arenaSel = (this.arenaSel + 1) % n; this.renderArenas(); this.app.audio.play('ui'); }
    else if (['KeyJ', 'Enter', 'Numpad1', 'NumpadEnter'].includes(code)) this.goFight();
    else if (code === 'Escape') { this.openSelect(); }
  }
  goFight() {
    this.app.audio.play('confirm');
    this.app.startMatch({ p1: IDS[this.sel[0]], p2: IDS[this.sel[1]], arena: Object.keys(ARENAS)[this.arenaSel], mode: this.app.mode, difficulty: this.diff });
  }
  // ---------------- opções
  buildOptions() {
    const s = this.app.settings;
    const opts = [
      ['Volume geral', 'range', 'vol_master'], ['Música', 'range', 'vol_music'], ['Efeitos', 'range', 'vol_sfx'], ['Voz do locutor', 'range', 'vol_voice'], ['Vozes', 'range', 'vol_voices'],
      ['Intensidade do sangue', 'select', 'bloodLevel', [['0', 'Desligado'], ['0.5', 'Baixa'], ['1', 'Normal'], ['2', 'Extrema']]],
      ['Persistência do sangue entre rounds', 'select', 'bloodPersist', [['1', 'Sim'], ['0', 'Não']]],
      ['Perigos e transições de arena', 'select', 'hazards', [['1', 'Ativados'], ['0', 'Desativados (competitivo)']]],
      ['Qualidade gráfica (recarrega)', 'select', 'quality', [['auto', 'Automática (ajusta a resolução)'], ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']]],
      ['Mostrar qps', 'select', 'showFps', [['0', 'Não'], ['1', 'Sim']]],
      ['Redução de tremor da câmera', 'select', 'reduceShake', [['0', 'Não'], ['1', 'Sim']]],
      ['Redução de flashes', 'select', 'reduceFlash', [['0', 'Não'], ['1', 'Sim']]],
      ['Controles de toque', 'select', 'touchMode', [['auto', 'Automático'], ['on', 'Sempre'], ['off', 'Nunca']]],
      ['Transparência dos botões de toque', 'select', 'touchAlpha', [['0', 'Normal'], ['1', 'Alta']]],
    ];
    $('optList').innerHTML = opts.map(([label, type, key, choices]) => {
      const v = s[key];
      if (type === 'range') return `<label>${label}</label><input type="range" min="0" max="1" step="0.05" value="${v}" data-k="${key}">`;
      return `<label>${label}</label><select data-k="${key}">${choices.map(([val, t]) => `<option value="${val}" ${String(v) === val ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    }).join('');
    $('optList').querySelectorAll('[data-k]').forEach((el) => el.addEventListener('input', () => this.app.setOption(el.dataset.k, el.value)));
    this.buildKeymap();
  }
  // v0.4: remapeamento de teclado (J1 e J2) e de gamepad (J1 e J2). Clique e pressione a nova tecla/botão
  // (Esc cancela; tecla repetida troca com a outra ação; tecla do outro jogador é recusada).
  buildKeymap() {
    const dev = this.app.devices, who = this.kmWho || 'k0', p = +who[1], pad = who[0] === 'p';
    $('keymapWho').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.w === who));
    const note = this.kmNote || (pad ? (dev.padConnected(p) ? `Gamepad ${p + 1} conectado. Direções: analógico esquerdo / direcional.` : `Nenhum gamepad na porta ${p + 1} — conecte e aperte um botão. Direções: analógico esquerdo / direcional.`) : p ? 'Jogador 2: setas + teclado numérico por padrão (Insert/Home/Delete/End/PgUp/PgDn como alternativa).' : 'Jogador 1: no modo 1 jogador as setas também movem.');
    $('keymapNote').textContent = note;
    if (pad) {
      const m = dev.getPad(p);
      $('keymapList').innerHTML = PAD_ACTIONS.map((a) => `<label>${ACTION_LABEL[a]}</label><button data-a="${a}">${padName(m[a])}</button>`).join('');
    } else {
      const b = dev.getBindings(p);
      $('keymapList').innerHTML = ACTIONS.map((a) => `<label>${ACTION_LABEL[a]}</label><button data-a="${a}">${keyName(b[a])}</button>`).join('');
    }
    $('keymapList').querySelectorAll('button').forEach((btn) => btn.addEventListener('click', () => {
      this.kmNote = '';
      if (pad) {
        btn.textContent = `Aperte um botão no gamepad ${p + 1}… (Esc cancela)`; btn.classList.add('wait');
        dev.capture = (code) => { if (code === 'Escape') dev.cancelPadCapture(); };
        dev.capturePad(p, (i) => {
          dev.capture = null;
          if (i == null) this.kmNote = 'Nenhum botão recebido.';
          else { const nm = dev.rebindPad(btn.dataset.a, i, p); this.app.setOption(p ? 'padmap2' : 'padmap1', JSON.stringify(nm)); }
          this.buildKeymap();
        });
        return;
      }
      btn.textContent = 'Pressione uma tecla… (Esc cancela)'; btn.classList.add('wait');
      dev.capture = (code) => {
        if (code !== 'Escape') {
          const nb = dev.rebind(btn.dataset.a, code, p);
          if (nb) this.app.setOption(p ? 'keymap2' : 'keymap1', JSON.stringify(nb));
          else this.kmNote = `A tecla ${keyName(code)} já é do Jogador ${2 - p}.`;
        }
        this.buildKeymap();
      };
    }));
  }
  ending(charId, end, continues) {
    const ch = CHARACTERS[charId];
    $('endTitle').textContent = `FINAL DE ${ch.name.toUpperCase()} — ${end.title}`;
    $('endText').innerHTML = end.text.map((t) => `<p>${t}</p>`).join('') + `<p class="sig">Escada Arcade concluída${continues ? ` · ${continues} continuaç${continues > 1 ? 'ões' : 'ão'}` : ' sem continuar'}</p>`;
    this.show('ending');
    this.app.audio.startMusic('menu');
  }
  // ---------------- lista de golpes
  showMoves(id) {
    document.querySelectorAll('#scr-moves .tabs button').forEach((b) => b.classList.toggle('on', b.dataset.ch === id));
    const el = $('moveList');
    if (id === 'controls') { el.innerHTML = controlsHtml(this.app.devices); return; }
    const ch = CHARACTERS[id];
    const rowN = (mid) => { const m = ch.moves[mid]; const fd = moveFrameData(m); const h = m.hits[0]; return `<tr><td>${m.name}</td><td>${RL(NORMAL_LABEL[mid] || '')}</td><td>${h ? h.dmg : '-'}</td><td>${h ? LEVEL[h.level] : '-'}</td><td>${fd.startup ?? '-'}</td><td>${m.air ? '-' : fd.advBlock ?? '-'}</td></tr>`; };
    const baseNormals = ['lp', 'hp', 'lk', 'hk', 'lp2', 'lk2', 'clp', 'chp', 'clk', 'chk', 'jlp', 'jhp', 'jlk', 'jhk'];
    const extraNormals = Object.keys(ch.moves).filter((id) => {
      const m = ch.moves[id];
      return (m.kind || 'normal') === 'normal' && id !== 'grab_whiff' && !baseNormals.includes(id);
    });
    const normals = [...baseNormals, ...extraNormals].filter((id) => ch.moves[id]);
    const specials = ch.specials.map((s) => { const m = ch.moves[s.move]; const t = m.spawn ? ch.projectiles[m.spawn[0].proj] : null; const dmg = t ? t.hit.dmg : m.hits.reduce((a, h) => a + h.dmg, 0) || '-'; return `<tr><td>${m.name}</td><td>${s.cmd.label}${s.simple ? ` <small>(${keyFor('special')}${{ n: '', f: ' + →', b: ' + ←', d: ' + ↓' }[s.simple]})</small>` : ''}</td><td>${dmg}</td></tr>`; }).join('');
    el.innerHTML = `<h5>${ch.name.toUpperCase()}, ${ch.title.toUpperCase()}</h5>
      <table><tr><th>Golpe básico</th><th>Comando</th><th>Dano</th><th>Nível</th><th>Início</th><th>Vant. bloqueio</th></tr>${normals.map(rowN).join('')}
      <tr><td>${ch.throwName} (agarrão)</td><td>${RL('O')} (perto)</td><td>${ch.throwDmg}</td><td>Agarrão</td><td>-</td><td>-</td></tr></table>
      <h5>ESPECIAIS (${RL('J')}+${RL('K')} durante o especial = Potencializado, 1 barra)</h5><table><tr><th>Especial</th><th>Comando</th><th>Dano</th></tr>${specials}</table>
      <h5>SUPERGOLPES (2 barras)</h5><table><tr><th>Supergolpe</th><th>Comando</th><th>Dano</th><th>Nível</th></tr>${[[ch.superMove, RL('U + I') + ` (ou ${keyFor('special')} + ↑)`], [ch.superMove2, RL('↓ + U + I') + ` (ou ${keyFor('special')} + ↗)`]].filter(([id]) => id).map(([id, cmd]) => { const m = ch.moves[id]; return `<tr><td>${m.name}</td><td>${cmd}</td><td>${m.seq.hits.reduce((a, h) => a + h.dmg, 0)}</td><td>${LEVEL[m.hits[0].level]}</td></tr>`; }).join('')}</table>
      <h5>TRANSFORMAÇÃO (Fúria cheia)</h5><table><tr><td>${ch.transform}</td><td>${RL('L + O')}</td><td>+20% de dano por 10 s</td></tr></table>
      <h5>COMBOS</h5><table>${ch.combos.map((c) => `<tr><td>${c.name}</td><td>${RL(c.input)}</td></tr>`).join('')}</table>
      <h5>SENTENÇAS DE SANGUE (após "FINALIZE-O!")</h5><table>${ch.fatalities.map((f) => `<tr><td>${f.name}${f.proposal ? ' <small>(nome proposto)</small>' : ''}</td><td>${RL(f.label)}</td><td>Toque/atalho: ${keyFor('special')}${{ n: '', d: ' + ↓', f: ' + →', b: ' + ←' }[f.simple] || ''}</td></tr>`).join('')}</table>
      <h5>ARENAS INTERATIVAS (desativáveis em Opções)</h5><table>
      <tr><td>Corrente do Muro (Coliseu/Fosso)</td><td>↑ + ${RL('O')} de costas para a borda</td><td>salta por cima do oponente</td></tr>
      <tr><td>Estátua do Carrasco (Catedral/Cripta)</td><td>↑ + ${RL('O')} de costas para a borda</td><td>tomba sobre o oponente (90, alto; 1 por lado/round)</td></tr>
      <tr><td>Poço de Lava / Braseiro Profano</td><td>derrube o oponente na borda</td><td>+50 de dano</td></tr>
      <tr><td>Transição (Portão do Fosso / Queda na Cripta)</td><td>golpe pesado que derruba colado à borda</td><td>+70 de dano e muda de cenário (1 vez por luta)</td></tr></table>`;
  }
  results(match, arcade) {
    const r = match.result;
    let btns = [['rematch', 'Revanche'], ['reselect', 'Escolher lutadores'], ['quit', 'Menu principal']];
    if (arcade) {
      const last = arcade.stage >= arcade.ladder.length - 1;
      btns = r.winner === 0 ? [last ? ['ending', 'Ver o final'] : ['next', `Próxima luta (${arcade.stage + 2}/${arcade.ladder.length})`], ['quit', 'Desistir (menu)']]
        : [['retry', 'Continuar (tentar de novo)'], ['quit', 'Menu principal']];
    }
    $('resultMenu').innerHTML = btns.map(([a, t]) => `<button data-act="${a}">${t}</button>`).join('');
    const w = r.winner >= 0 ? match.fighters[r.winner] : null;
    $('resTitle').textContent = w ? `${w.ch.name.toUpperCase()} VENCE` : 'EMPATE';
    $('resSub').textContent = r.fatality ? `SENTENÇA DE SANGUE: ${r.fatalityName}` : w ? 'Misericórdia… ou fraqueza?' : '';
    $('resStats').innerHTML = match.fighters.map((f) => {
      const s = f.stats;
      return `<b>${f.ch.name}</b><div class="statline">${s.hits} acertos · maior combo ${s.maxCombo} · dano ${Math.round(s.dmg / 10)}%`
        + ` · bloqueios ${s.blocks} · defesa perfeita ${s.perfects || 0} · contra-ataques ${s.counters || 0}`
        + ` · punições ${s.punishes || 0} · quebras ${s.breakers || 0} · especiais ${s.specials || 0}`
        + (s.maxComboTaken ? ` · maior combo sofrido ${s.maxComboTaken}` : '')
        + `</div>`;
    }).join('');
    this.show('results');
  }
}

export function controlsHtml(dev) {
  const k = keyFor, k2 = (a) => keyFor(a, 1);
  const pads = dev ? [dev.getPad(0), dev.getPad(1)] : [null, null].map(() => ({ lp: [2], hp: [3], lk: [0], hk: [1], block: [5, 7], grab: [4], dodge: [6], special: [10, 11] }));
  return `<h5>TECLADO — JOGADOR 1 (teclas atuais; remapeie em Opções)</h5><table>
  <tr><td>Movimento</td><td>${k('up')} ${k('left')} ${k('down')} ${k('right')} (setas também no modo 1 jogador)</td></tr>
  <tr><td>Soco rápido / forte</td><td>${k('lp')} / ${k('hp')}</td></tr><tr><td>Chute rápido / forte</td><td>${k('lk')} / ${k('hk')}</td></tr>
  <tr><td>Bloqueio</td><td>${k('block')} (segure; agachado bloqueia baixos)</td></tr><tr><td>Agarrão</td><td>${k('grab')}</td></tr>
  <tr><td>Esquiva</td><td>${k('dodge')}</td></tr><tr><td>Especial simplificado</td><td>${k('special')} (+ direção)</td></tr>
  <tr><td>Especial potencializado</td><td>Comando + ${k('lp')}+${k('hp')}</td></tr><tr><td>Supergolpe 1 / 2</td><td>${k('lk')} + ${k('hk')} / ↓ + ${k('lk')} + ${k('hk')}</td></tr>
  <tr><td>Elemento da arena</td><td>↑ + ${k('grab')} perto da borda (de costas para ela)</td></tr>
  <tr><td>Transformação (Fúria cheia)</td><td>${k('block')} + ${k('grab')}</td></tr><tr><td>Quebra de combo (2 barras)</td><td>${k('dodge')} + ${k('block')} durante combo sofrido</td></tr>
  <tr><td>Escapar de agarrão</td><td>${k('grab')} logo após ser agarrado</td></tr><tr><td>Pausa</td><td>Esc</td></tr></table>
  <h5>TECLADO — JOGADOR 2 (teclas atuais; remapeie em Opções)</h5><table>
  <tr><td>Movimento</td><td>${k2('up')} ${k2('left')} ${k2('down')} ${k2('right')}</td></tr><tr><td>Soco rápido / forte</td><td>${k2('lp')} / ${k2('hp')}</td></tr>
  <tr><td>Chute rápido / forte</td><td>${k2('lk')} / ${k2('hk')}</td></tr><tr><td>Bloqueio / Agarrão</td><td>${k2('block')} / ${k2('grab')}</td></tr>
  <tr><td>Esquiva / Especial simplificado</td><td>${k2('dodge')} / ${k2('special')}</td></tr></table>
  <h5>CELULAR</h5><table><tr><td>Direcional virtual</td><td>lado esquerdo</td></tr><tr><td>SR SF CR CF</td><td>socos e chutes rápido/forte</td></tr><tr><td>DEF / AGR / ESQ</td><td>bloqueio, agarrão, esquiva</td></tr><tr><td>ESP</td><td>especial simplificado (neutro, →, ←, ↓; ↑ = supergolpe 1, ↗ = supergolpe 2). Na finalização: ESP, ESP+↓, ESP+→, ESP+← escolhem a Sentença</td></tr></table>
  <h5>GAMEPAD (J1 / J2 — remapeie em Opções)</h5><table><tr><td>Movimento</td><td>analógico esquerdo ou direcional</td></tr>${PAD_ACTIONS.map((a) => `<tr><td>${ACTION_LABEL[a]}</td><td>${padName(pads[0][a])} / ${padName(pads[1][a])}</td></tr>`).join('')}</table>`;
}
