import { MAJOR_ARCANA_QUIZ, QUIZ_PASSING_SCORE, type QuizQuestion } from "@/data/tarot-quiz";
import { COURT_QUIZ, CUPS_QUIZ, PENTACLES_QUIZ, SWORDS_QUIZ, WANDS_QUIZ } from "@/data/tarot-quiz-suits";

export interface QuizDef { course: string; lesson: string; passing: number; questions: QuizQuestion[] }

const QUIZZES: QuizDef[] = [
  { course: "tarot-complete-course", lesson: "major-arcana-quiz", passing: QUIZ_PASSING_SCORE, questions: MAJOR_ARCANA_QUIZ },
  { course: "tarot-complete-course", lesson: "suit-of-wands-quiz", passing: QUIZ_PASSING_SCORE, questions: WANDS_QUIZ },
  { course: "tarot-complete-course", lesson: "suit-of-cups-quiz", passing: QUIZ_PASSING_SCORE, questions: CUPS_QUIZ },
  { course: "tarot-complete-course", lesson: "suit-of-swords-quiz", passing: QUIZ_PASSING_SCORE, questions: SWORDS_QUIZ },
  { course: "tarot-complete-course", lesson: "suit-of-pentacles-quiz", passing: QUIZ_PASSING_SCORE, questions: PENTACLES_QUIZ },
  { course: "tarot-complete-course", lesson: "court-cards-quiz", passing: QUIZ_PASSING_SCORE, questions: COURT_QUIZ },
];

export const findQuiz = (course: string, lesson: string) => QUIZZES.find((q) => q.course === course && q.lesson === lesson) ?? null;

/** The question text only: never sent with answers or explanations. */
export const publicQuestions = (q: QuizDef) => q.questions.map(({ id, prompt, options }) => ({ id, prompt, options }));

export interface GradedQuestion { id: string; correct: boolean; answer: number; chosen: number | null; explain: string }

/** Grades submitted answers ({questionId: optionIndex}); missing or invalid answers count as wrong. */
export function grade(q: QuizDef, answers: unknown) {
  const given = answers && typeof answers === "object" && !Array.isArray(answers) ? (answers as Record<string, unknown>) : {};
  const results: GradedQuestion[] = q.questions.map((x) => {
    const v = given[x.id];
    const chosen = typeof v === "number" && Number.isInteger(v) && v >= 0 && v < x.options.length ? v : null;
    return { id: x.id, correct: chosen === x.answer, answer: x.answer, chosen, explain: x.explain };
  });
  const right = results.filter((r) => r.correct).length;
  const score = Math.round((right / q.questions.length) * 100);
  return { results, right, total: q.questions.length, score, passed: score >= q.passing };
}
