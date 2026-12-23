import { z } from "zod";

export const QUESTION_TYPES = [
  "short_text", "long_text", "single_choice", "multiple_choice", "dropdown",
  "rating", "linear_scale", "yes_no", "number", "date", "email",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const CHOICE_TYPES: readonly QuestionType[] = ["single_choice", "multiple_choice", "dropdown"];
export const isChoice = (type: QuestionType) => CHOICE_TYPES.includes(type);

const label = z.string().max(100);
export const configSchema = z.object({
  options: z.array(z.object({ id: z.string().min(1).max(40), label: z.string().max(300) })).max(100).optional(),
  min: z.number().min(-1e15).max(1e15).optional(),
  max: z.number().min(-1e15).max(1e15).optional(),
  minLabel: label.optional(),
  maxLabel: label.optional(),
  placeholder: z.string().max(200).optional(),
});

export const questionSchema = z.object({
  id: z.uuid(),
  type: z.enum(QUESTION_TYPES),
  title: z.string().max(500),
  description: z.string().max(1000),
  required: z.boolean(),
  config: configSchema,
});

export const DEFAULT_THEME = { accent: "#2743d9", background: "plain", font: "sans" } as const;
export const themeSchema = z.object({
  accent: z.string().regex(/^#[0-9a-f]{6}$/i).catch(DEFAULT_THEME.accent),
  background: z.enum(["plain", "tint", "bold"]).catch(DEFAULT_THEME.background),
  font: z.enum(["sans", "serif", "mono"]).catch(DEFAULT_THEME.font),
});

export const settingsSchema = z.object({
  submitLabel: z.string().max(40).catch("Submit"),
  thankYouTitle: z.string().max(120).catch("Thank you!"),
  thankYouMessage: z.string().max(1000).catch("Your response has been recorded."),
  showProgress: z.boolean().catch(true),
  showNumbers: z.boolean().catch(true),
});

export const surveyContentSchema = z.object({
  title: z.string().max(200),
  description: z.string().max(2000),
  theme: themeSchema,
  settings: settingsSchema,
  questions: z.array(questionSchema).max(300),
});

export const publicSurveySchema = surveyContentSchema.extend({ slug: z.string() });

export type Question = z.infer<typeof questionSchema>;
export type QuestionConfig = z.infer<typeof configSchema>;
export type SurveyTheme = z.infer<typeof themeSchema>;
export type SurveySettings = z.infer<typeof settingsSchema>;
export type SurveyContent = z.infer<typeof surveyContentSchema>;
export type PublicSurvey = z.infer<typeof publicSurveySchema>;
export type SurveyStatus = "draft" | "published";

export type AnswerValue = string | number | boolean | string[];
export type Answers = Record<string, AnswerValue>;

export type PublishIssue = { questionId?: string; message: string };

/** Everything that must be fixed before respondents can see the survey. */
export function getPublishIssues(survey: Pick<SurveyContent, "title" | "questions">): PublishIssue[] {
  const issues: PublishIssue[] = [];
  if (!survey.title.trim()) issues.push({ message: "Give the survey a title." });
  if (survey.questions.length === 0) issues.push({ message: "Add at least one question." });
  survey.questions.forEach((question, index) => {
    const add = (message: string) =>
      issues.push({ questionId: question.id, message: `Question ${index + 1}: ${message}` });
    if (!question.title.trim()) add("write the question.");
    if (isChoice(question.type)) {
      const labels = (question.config.options ?? []).map((option) => option.label.trim());
      if (labels.length < 2) add("add at least two options.");
      else if (labels.some((text) => !text)) add("fill in or remove the empty option.");
      else if (new Set(labels).size !== labels.length) add("make every option different.");
    }
    const { min, max } = question.config;
    if (min !== undefined && max !== undefined && min >= max) add("the minimum must be below the maximum.");
  });
  return issues;
}
