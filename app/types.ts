export interface Player {
  name: string;
  hcp: number;
  color: string;
  active: boolean;
}

export interface Round {
  date: string;
  gross: number | null;
  diff: number;
  courseRating: number;
  slopeRating: number;
  scores: number[] | null;
  isInitial: boolean;
}

export interface BetResult {
  pa: Player;
  pb: Player;
  diff: number;
  giver: Player;
  receiver: Player;
  strokes: { hole: number; par: number }[];
}