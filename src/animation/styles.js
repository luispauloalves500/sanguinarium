// Estilos de luta por personagem (GDD §4): offsets de pose + ritmo visual.
// Só afeta a animação (leitura da simulação). A jogabilidade (velocidade, IA, frames)
// fica nos dados do lutador em moves.js.
import { STANCE, POSE_KEYS } from './poses.js';

/** Soma offsets a uma pose (chaves ausentes = 0). */
export function addOffset(out, base, off) {
  for (const k of POSE_KEYS) out[k] = (base[k] ?? STANCE[k]) + (off && off[k] || 0);
  return out;
}

// Arquétipos e posturas reconhecíveis, segundo o GDD.
export const STYLES = {
  varkhan: {
    label: 'Carrasco de média distância',
    archetype: 'bruiser',
    breathe: 0.85, walkRate: 0.95, walkBob: 1.05, overshoot: 1.15, blendIdle: 8, blendWalk: 18,
    stance: { spx: 0.1, aBx: -0.35, eB: 0.15, aAx: -0.08, nx: -0.08, lAz: 0.04, lBz: -0.04 },
    attack: { aBx: -0.15, spx: 0.08, spy: 0.1 },
    block: { spx: 0.06, aAx: -0.1, aBx: -0.1 },
    intro: { aBx: -0.8, eB: 0.2, spx: -0.1, nx: -0.15 },
  },
  lilith: {
    label: 'Feiticeira, controle de espaço',
    archetype: 'zoner',
    breathe: 1.15, walkRate: 1.05, walkBob: 0.85, overshoot: 0.95, blendIdle: 7, blendWalk: 16, liftIdle: 0.02,
    stance: { spy: 0.18, aAx: -0.2, aAz: -0.2, eA: 0.25, aBx: 0.15, eB: -0.15, nx: -0.08, lBx: 0.08 },
    attack: { aAx: -0.15, aAz: 0.1, spy: 0.12 },
    intro: { aAx: -0.5, aBx: -0.5, eA: 0.4, eB: 0.4, py: 0.04 },
  },
  kazuro: {
    label: 'Samurai veloz, postura baixa',
    archetype: 'rushdown',
    breathe: 0.55, walkRate: 1.28, walkBob: 0.7, overshoot: 0.82, blendIdle: 12, blendWalk: 26,
    stance: { spx: 0.28, nx: 0.1, py: -0.03, aAx: 0.25, eA: -0.35, aAz: 0.25, aBx: -0.45, eB: 0.2, aBz: 0.35, lAx: -0.22, kA: 0.28, lBx: -0.08, kB: 0.22 },
    attack: { aBx: -0.2, aBz: 0.2, spy: 0.15, spx: 0.08 },
    block: { spx: 0.12, aBx: -0.2, eB: -0.2 },
    walk: { spx: 0.12, py: -0.02 },
    intro: { aBx: -0.6, aBz: 0.5, eB: 0.1, spx: 0.15, spy: 0.2 },
  },
  brakkor: {
    label: 'Demônio gigante, agarrões pesados',
    archetype: 'grappler',
    breathe: 1.25, walkRate: 0.68, walkBob: 1.45, overshoot: 1.35, blendIdle: 5, blendWalk: 10,
    stance: { spx: -0.06, py: 0.02, aAx: 0.25, aAz: 0.28, eA: 0.35, aBx: 0.2, aBz: -0.28, eB: 0.3, lAz: 0.08, lBz: -0.08, nx: -0.12 },
    attack: { aAx: 0.15, aBx: 0.1, spx: 0.12, py: 0.02 },
    walk: { spx: 0.08, py: 0.02 },
    intro: { aAx: 0.3, aBx: 0.3, eA: 0.4, eB: 0.4, spx: -0.2, nx: -0.2 },
  },
  nymera: {
    label: 'Assassina ágil e acrobática',
    archetype: 'mixup',
    breathe: 1.1, walkRate: 1.22, walkBob: 1.15, overshoot: 0.9, blendIdle: 11, blendWalk: 24,
    stance: { spx: 0.06, spy: -0.16, aAx: -0.15, aAz: 0.22, eA: 0.15, aBx: 0.1, aBz: -0.28, eB: 0.1, lAx: -0.12, kA: 0.15, lBx: 0.18, lBz: -0.1, nx: 0.06 },
    attack: { aAz: 0.2, spy: -0.12, spx: -0.05 },
    walk: { spy: -0.08 },
    intro: { aAx: -0.35, aAz: 0.3, aBx: 0.2, py: 0.05, spy: -0.2 },
  },
  pestilus: {
    label: 'Alquimista, dano por área',
    archetype: 'keepaway',
    breathe: 0.9, walkRate: 0.82, walkBob: 0.75, overshoot: 0.95, blendIdle: 7, blendWalk: 14,
    stance: { spx: 0.22, nx: 0.22, spy: -0.12, aAx: -0.15, eA: -0.2, aBx: 0.2, eB: -0.25, aBz: 0.15, lAx: -0.1, kA: 0.12 },
    attack: { aAx: -0.1, eA: -0.15, nx: 0.1, spx: 0.1 },
    intro: { aAx: -0.3, eA: -0.3, nx: 0.25, spx: 0.15 },
  },
  rx99: {
    label: 'Máquina rígida e mecânica',
    archetype: 'midrange',
    breathe: 0.15, walkRate: 0.8, walkBob: 0.45, overshoot: 0.7, blendIdle: 16, blendWalk: 28,
    stance: { spx: -0.04, nx: 0, spy: 0, aAx: -0.05, eA: 0.45, aBx: -0.05, eB: 0.45, lAx: 0.08, kA: -0.12, lBx: 0.08, kB: -0.08, py: 0.01 },
    attack: { eA: 0.15, eB: 0.15, spy: 0, spx: 0 },
    walk: { py: 0.02, spx: -0.04 },
    intro: { aAx: -0.4, aBx: -0.4, eA: 0.5, eB: 0.5, spx: 0 },
  },
  fenrakk: {
    label: 'Licantropo feral, postura baixa',
    archetype: 'rushdown',
    breathe: 1.35, walkRate: 1.4, walkBob: 1.35, overshoot: 1.05, blendIdle: 13, blendWalk: 26,
    stance: { spx: 0.42, py: -0.07, nx: 0.18, aAx: 0.45, aAz: 0.35, eA: 0.55, aBx: 0.4, aBz: -0.35, eB: 0.5, lAx: -0.35, kA: 0.45, lBx: -0.15, kB: 0.4 },
    attack: { aAz: 0.25, aBz: -0.2, spx: 0.15, aAx: 0.15 },
    walk: { spx: 0.2, py: -0.04, aAx: 0.2, aBx: 0.2 },
    crouch: { spx: 0.1, aAx: 0.2, aBx: 0.2 },
    intro: { spx: 0.2, aAx: 0.3, aBx: 0.3, nx: 0.2, py: -0.04 },
  },
  azrael: {
    label: 'Guerreiro celestial, ataques aéreos',
    archetype: 'aerial',
    breathe: 1.05, walkRate: 1.0, walkBob: 0.8, overshoot: 1.05, blendIdle: 8, blendWalk: 16, liftIdle: 0.035,
    stance: { spx: -0.12, nx: -0.12, aAx: -0.25, aAz: 0.45, eA: 0.2, aBx: -0.2, aBz: -0.45, eB: 0.2, lAx: 0.05, lBx: 0.1 },
    attack: { aAz: 0.2, aBz: -0.2, spx: -0.1 },
    intro: { aAx: -0.7, aBx: -0.7, eA: 0.3, eB: 0.3, spx: -0.2, py: 0.06 },
  },
  seraphis: {
    label: 'Rainha graciosa e flutuante',
    archetype: 'zoner',
    breathe: 1.2, walkRate: 0.88, walkBob: 0.5, overshoot: 0.88, blendIdle: 6, blendWalk: 12, liftIdle: 0.09,
    stance: { spx: -0.04, spy: 0.22, nx: -0.06, aAx: -0.45, aAz: 0.3, eA: 0.35, aBx: 0.15, aBz: -0.35, eB: 0.1, lBx: 0.12, lBz: -0.1, py: 0.03 },
    attack: { aAx: -0.2, aAz: 0.15, spy: 0.15 },
    walk: { py: 0.03 },
    intro: { aAx: -0.8, aAz: 0.4, eA: 0.4, spy: 0.25, py: 0.08 },
  },
  dullahan: {
    label: 'Cavaleiro rígido e espectral',
    archetype: 'midrange',
    breathe: 0.4, walkRate: 0.86, walkBob: 0.7, overshoot: 1.1, blendIdle: 7, blendWalk: 15,
    stance: { spx: -0.14, nx: 0.12, aBx: -0.85, eB: 0.4, aBz: -0.22, aAx: 0.22, eA: -0.45, aAz: 0.2, lAx: 0.08, lBx: 0.06, spy: 0.08 },
    attack: { aBx: -0.2, eB: 0.1, spx: 0.05 },
    intro: { aBx: -0.7, eB: 0.2, spx: 0.05, spy: 0.1 },
  },
  magnus: {
    label: 'Lutador corporal, guarda de boxe',
    archetype: 'striker',
    breathe: 0.95, walkRate: 1.12, walkBob: 1.0, overshoot: 1.12, blendIdle: 10, blendWalk: 22,
    stance: { spx: 0.16, nx: -0.06, aAx: -0.25, aAz: -0.15, eA: -0.35, aBx: -0.2, aBz: 0.12, eB: -0.3, lAx: -0.18, kA: 0.15, lBx: 0.12, py: -0.01 },
    attack: { eA: -0.15, eB: -0.1, spy: 0.12, spx: 0.08 },
    block: { aAx: -0.15, aBx: -0.15, eA: -0.2, eB: -0.2 },
    intro: { aAx: -0.4, aBx: -0.4, eA: -0.2, eB: -0.2, spy: 0.1, spx: 0.1 },
  },
};

export function styleOf(charId) {
  return STYLES[charId] || STYLES.varkhan;
}

/** Aplica o offset de estilo (stance, walk, block, etc.) sobre a pose já montada. */
export function applyStyle(out, charId, layer = 'stance') {
  const s = styleOf(charId);
  const off = s[layer];
  if (!off) return out;
  for (const k of POSE_KEYS) if (off[k]) out[k] += off[k];
  return out;
}

export function styleIds() { return Object.keys(STYLES); }
