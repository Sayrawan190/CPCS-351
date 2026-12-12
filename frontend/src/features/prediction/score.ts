import { decimal } from '../science/data';

export function formatScore(score: number, threshold: number) {
  // Prefer four places, but do not visually merge unequal values at the cutoff.
  if (score === threshold || score.toFixed(4) !== threshold.toFixed(4))
    return decimal(score, 4);
  return String(score);
}
