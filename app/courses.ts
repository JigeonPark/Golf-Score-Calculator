export interface GolfCoursePreset {
  id: string;
  nameKo: string;
  nameEn: string;
  courseRating: number;
  slopeRating: number;
  pars: number[];
}

export const DEFAULT_PARS = [4, 3, 5, 4, 3, 5, 4, 3, 4, 4, 3, 5, 4, 3, 5, 4, 3, 4];

export const COURSE_PRESETS: GolfCoursePreset[] = [
  {
    id: "custom",
    nameKo: "직접 입력",
    nameEn: "Custom",
    courseRating: 69.5,
    slopeRating: 117,
    pars: [4, 3, 5, 4, 3, 5, 4, 3, 4, 4, 3, 5, 4, 3, 5, 4, 3, 4],
  },
  {
    id: "regency-park",
    nameKo: "리젠시 파크 (Regency Park)",
    nameEn: "Regency Park Community Golf Course",
    courseRating: 69.5,
    slopeRating: 117,
    // Par 70 (OUT 35 / IN 35)
    pars: [4, 3, 5, 4, 3, 5, 4, 3, 4, 4, 3, 5, 4, 3, 5, 4, 3, 4],
  },
  {
    id: "highercombe",
    nameKo: "하이어콤 (Highercombe)",
    nameEn: "Highercombe Golf & Country Club",
    courseRating: 70.0,
    slopeRating: 119,
    // Par 70 (OUT 35 / IN 35)
    pars: [4, 5, 4, 4, 3, 4, 3, 4, 4, 3, 4, 4, 4, 4, 4, 4, 5, 3],
  },
];
