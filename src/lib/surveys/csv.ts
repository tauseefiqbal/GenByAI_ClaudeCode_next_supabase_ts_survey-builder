import { formatAnswer } from "./questions";
import type { Answers, Question } from "./schema";

export type ResponseRow = { id: string; submitted_at: string; duration_seconds: number | null; answers: Answers };

/**
 * Quotes a cell and stops spreadsheets from running respondent text as a
 * formula. Plain numbers such as -5 are left alone.
 */
export function csvCell(value: string): string {
  const risky = /^[=+\-@\t\r]/.test(value) && !/^-?\d+(\.\d+)?$/.test(value);
  const text = risky ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const line = (cells: string[]) => cells.map(csvCell).join(",") + "\r\n";

export const csvHeader = (questions: Question[]) =>
  line(["Response ID", "Submitted at (UTC)", "Duration (seconds)", ...questions.map((q) => q.title)]);

export const csvRow = (questions: Question[], row: ResponseRow) =>
  line([
    row.id, new Date(row.submitted_at).toISOString(), row.duration_seconds?.toString() ?? "",
    ...questions.map((q) => formatAnswer(q, row.answers[q.id])),
  ]);

export function csvFilename(title: string): string {
  const base = title.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase().slice(0, 60);
  return `${base || "survey"}-responses.csv`;
}
