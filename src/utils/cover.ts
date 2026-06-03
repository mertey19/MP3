/**
 * Deterministic gradient generator for tracks without cover art.
 * The same seed always maps to the same pleasant two-color gradient,
 * so a track keeps a stable "identity" color across the UI.
 */

const PALETTES: [string, string][] = [
  ['#8b5cf6', '#d946ef'], // violet -> fuchsia
  ['#6366f1', '#8b5cf6'], // indigo -> violet
  ['#06b6d4', '#3b82f6'], // cyan -> blue
  ['#f43f5e', '#f97316'], // rose -> orange
  ['#10b981', '#06b6d4'], // emerald -> cyan
  ['#f59e0b', '#ef4444'], // amber -> red
  ['#ec4899', '#8b5cf6'], // pink -> violet
  ['#14b8a6', '#6366f1'], // teal -> indigo
];

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0; // force 32-bit int
  }
  return Math.abs(hash);
}

export function gradientFor(seed: string): string {
  const [from, to] = PALETTES[hashString(seed || 'untitled') % PALETTES.length];
  return `linear-gradient(135deg, ${from}, ${to})`;
}
