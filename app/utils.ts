import { Round } from "./types";

export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const PARS = [4, 3, 5, 4, 3, 5, 4, 3, 4, 4, 3, 5, 4, 3, 5, 4, 3, 4];
export const TOTAL_PAR = 70;
export const COLORS = [
  "#1D4ED8", // 로얄 블루
  "#047857", // 에메랄드 그린
  "#DC2626", // 크림슨 레드
  "#7C3AED", // 바이올렛 퍼플
  "#D97706", // 앰버 오렌지
  "#0284C7", // 스카이 블루
  "#DB2777", // 마젠타 핑크
  "#0F766E", // 딥 틸
  "#EA580C", // 탄저린 오렌지
  "#4F46E5", // 인디고
  "#65A30D", // 올리브 라임
  "#9333EA", // 브라이트 퍼플
  "#0369A1", // 네이비 블루
  "#B45309", // 브론즈 브라운
];
export const SI_ORDER = [10, 2, 12, 4, 14, 6, 16, 8, 18, 1, 11, 3, 13, 5, 15, 7, 17, 9];

export const getStorageKey = (baseKey: string) => (IS_DEMO ? `${baseKey}_demo` : baseKey);

export const calcDifferential = (gross: number, cr: number, sr: number) =>
  ((gross - cr) * 113) / sr;

export const bestDiffCount = (n: number) => {
  if (n <= 3) return 1;
  if (n <= 5) return 1;
  if (n <= 6) return 2;
  if (n <= 8) return 2;
  if (n <= 11) return 3;
  if (n <= 14) return 4;
  if (n <= 16) return 5;
  if (n <= 18) return 6;
  if (n === 19) return 7;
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
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(getStorageKey("golf_rounds_" + playerName)) || "[]");
  } catch (e) {
    return [];
  }
};

export const getScoreClass = (v: string, par: number) => {
  if (v === "" || v === null) return "";
  const n = parseInt(v);
  if (isNaN(n)) return "";
  if (n <= par - 2) return "eagle";
  if (n === par - 1) return "birdie";
  if (n === par + 1) return "bogey";
  if (n >= par + 2) return "dbl";
  return "";
};
