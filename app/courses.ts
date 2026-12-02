export interface GolfCoursePreset {
  id: string;
  nameKo: string;
  nameEn: string;
  courseRating: number;
  slopeRating: number;
}

export const COURSE_PRESETS: GolfCoursePreset[] = [
  {
    id: "custom",
    nameKo: "직접 입력",
    nameEn: "Custom",
    courseRating: 69.5,
    slopeRating: 117,
  },
  {
    id: "regency-park",
    nameKo: "리젠시 파크 (Regency Park)",
    nameEn: "Regency Park Golf Course",
    courseRating: 69.5,
    slopeRating: 117,
  },
  {
    id: "north-adelaide",
    nameKo: "노스 애들레이드 (North Adelaide)",
    nameEn: "North Adelaide Golf Course",
    courseRating: 70.0,
    slopeRating: 120,
  },{
    id: "Highercombe",
    nameKo: "하이어콤 (Highercombe Golf)",
    nameEn: "Highercombe Golf",
    courseRating: 70.0,
    slopeRating: 120,
  },
];