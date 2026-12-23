import {
  AlignLeft, Calendar, ChevronDownSquare, CircleDot, Gauge, Hash, ListChecks, Mail, Star, ToggleLeft, Type,
  type LucideIcon,
} from "lucide-react";
import { isChoice, type AnswerValue, type Question, type QuestionConfig, type QuestionType } from "./schema";

export const QUESTION_META: Record<QuestionType, { label: string; hint: string; icon: LucideIcon }> = {
  short_text: { label: "Short text", hint: "Names, titles, one-line answers", icon: Type },
  long_text: { label: "Long text", hint: "Open feedback in their own words", icon: AlignLeft },
  single_choice: { label: "Single choice", hint: "Pick exactly one option", icon: CircleDot },
  multiple_choice: { label: "Multiple choice", hint: "Pick all that apply", icon: ListChecks },
  dropdown: { label: "Dropdown", hint: "One option from a long list", icon: ChevronDownSquare },
  rating: { label: "Star rating", hint: "Rate from one star up", icon: Star },
  linear_scale: { label: "Number scale", hint: "0–10 and similar scales", icon: Gauge },
  yes_no: { label: "Yes / No", hint: "A quick either-or", icon: ToggleLeft },
  number: { label: "Number", hint: "Amounts, ages, quantities", icon: Hash },
  date: { label: "Date", hint: "A calendar day", icon: Calendar },
  email: { label: "Email", hint: "A checked email address", icon: Mail },
};

export const newOption = (label: string) => ({ id: crypto.randomUUID().slice(0, 8), label });

export function defaultConfig(type: QuestionType): QuestionConfig {
  if (isChoice(type)) return { options: [newOption("Option 1"), newOption("Option 2")] };
  if (type === "rating") return { max: 5 };
  if (type === "linear_scale") return { min: 0, max: 10, minLabel: "Not likely", maxLabel: "Very likely" };
  return {};
}

export function createQuestion(type: QuestionType, patch: Partial<Question> = {}): Question {
  return {
    id: crypto.randomUUID(), type, title: "", description: "", required: false,
    config: defaultConfig(type), ...patch,
  };
}

/** Switching between choice types keeps the options that were already written. */
export function changeType(question: Question, type: QuestionType): Question {
  const keep = isChoice(question.type) && isChoice(type);
  return { ...question, type, config: keep ? question.config : defaultConfig(type) };
}

/** Whole-number steps shown by rating and scale questions, lowest first. */
export function scaleValues(question: Pick<Question, "type" | "config">): number[] {
  const min = question.type === "rating" ? 1 : (question.config.min ?? 0);
  const max = question.config.max ?? (question.type === "rating" ? 5 : 10);
  const length = Math.min(Math.max(Math.floor(max - min) + 1, 0), 21);
  return Array.from({ length }, (_, index) => min + index);
}

export function isEmptyAnswer(value: AnswerValue | null | undefined): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "string") return value.trim() === "";
  return Array.isArray(value) && value.length === 0;
}

/** Mirrors is_valid_answer() in the database, with messages for people. */
export function validateAnswer(question: Question, value: AnswerValue | undefined): string | null {
  if (value === undefined || isEmptyAnswer(value)) {
    return question.required ? "This question needs an answer." : null;
  }
  const { min, max, options = [] } = question.config;
  const known = (id: unknown) => options.some((option) => option.id === id);
  switch (question.type) {
    case "short_text":
      return typeof value === "string" && value.length <= 500 ? null : "Keep this under 500 characters.";
    case "long_text":
      return typeof value === "string" && value.length <= 5000 ? null : "Keep this under 5,000 characters.";
    case "email":
      return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? null : "Enter an email address like name@example.com.";
    case "date":
      return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
        ? null : "Enter a valid date.";
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > 1e15) return "Enter a number.";
      if (min !== undefined && value < min) return `Enter ${min} or more.`;
      if (max !== undefined && value > max) return `Enter ${max} or less.`;
      return null;
    case "rating":
    case "linear_scale":
      return typeof value === "number" && scaleValues(question).includes(value) ? null : "Choose a value on the scale.";
    case "yes_no":
      return typeof value === "boolean" ? null : "Choose yes or no.";
    case "single_choice":
    case "dropdown":
      return known(value) ? null : "Choose one of the options.";
    case "multiple_choice":
      return Array.isArray(value) && value.every(known) ? null : "Choose from the options.";
  }
}

/** Readable form of a stored answer for tables and CSV. */
export function formatAnswer(question: Pick<Question, "type" | "config">, value: AnswerValue | null | undefined): string {
  if (value === undefined || value === null) return "";
  const optionLabel = (id: string) =>
    question.config.options?.find((option) => option.id === id)?.label ?? "(removed option)";
  if (Array.isArray(value)) return value.map(optionLabel).join("; ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (isChoice(question.type)) return optionLabel(String(value));
  return String(value);
}

export function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  if (total < 60) return `${total} sec`;
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return total % 60 ? `${minutes} min ${total % 60} sec` : `${minutes} min`;
  return `${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
}
