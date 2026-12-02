import { Round } from './types';

export const PARS = [4, 3, 5, 4, 3, 5, 4, 3, 4, 4, 3, 5, 4, 3, 5, 4, 3, 4];
export const TOTAL_PAR = 70;
export const COLORS = ['#0000FF', '#008000', '#ff0000', '#fff000', '#800080', '#FFA500'];
export const SI_ORDER = [10, 2, 12, 4, 14, 6, 16, 8, 18, 1, 11, 3, 13, 5, 15, 7, 17, 9];

export const DEFAULT_PLAYERS = [
//   { name: '유영만', hcp: 27.7, color: COLORS[0], active: true },
//   { name: '황장성', hcp: 24.9, color: COLORS[1], active: true },
//   { name: '최장현', hcp: 21.4, color: COLORS[2], active: true },
//   { name: '장규찬', hcp: 21.4, color: COLORS[3], active: true },
];

export const calcDifferential = (gross: number, cr: number, sr: number) => ((gross - cr) * 113) / sr;

export const bestDiffCount = (n: number) => {
  if (n <= 3) return 1; if (n <= 5) return 1; if (n <= 6) return 2;
  if (n <= 8) return 2; if (n <= 11) return 3; if (n <= 14) return 4;
  if (n <= 16) return 5; if (n <= 18) return 6; if (n === 19) return 7;
  return 8;
};

export const calcHandicapIndex = (diffs: number[]) => {
  if (!diffs || diffs.length === 0) return null;
  const recent = diffs.slice(-20);
  const sorted = [...recent].sort((a, b) => a - b);
  const count = bestDiffCount(recent.length);
  const best = sorted.slice(0, count);
  const avg = best.reduce((a, b) => a + b, 0) / best.length;
  return Math.round(avg * 0.96 * 10) / 10;
};

export const getRounds = (playerName: string): Round[] => {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem('golf_rounds_' + playerName) || '[]');
  } catch (e) {
    return [];
  }
};

export const getScoreClass = (v: string, par: number) => {
  if (v === '' || v === null) return '';
  const n = parseInt(v);
  if (isNaN(n)) return '';
  if (n <= par - 2) return 'eagle';
  if (n === par - 1) return 'birdie';
  if (n === par + 1) return 'bogey';
  if (n >= par + 2) return 'dbl';
  return '';
};