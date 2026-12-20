export const QUIZ_STAGES = [
  { difficulty: "easy", count: 4, label: "Dễ" },
  { difficulty: "medium", count: 3, label: "Trung bình" },
  { difficulty: "hard", count: 3, label: "Vận dụng" },
] as const;

export type Difficulty = (typeof QUIZ_STAGES)[number]["difficulty"];
export const QUIZ_ROUND_SIZE = QUIZ_STAGES.reduce((sum, stage) => sum + stage.count, 0);

export function difficultyLabel(difficulty: Difficulty) {
  return QUIZ_STAGES.find((stage) => stage.difficulty === difficulty)?.label;
}
