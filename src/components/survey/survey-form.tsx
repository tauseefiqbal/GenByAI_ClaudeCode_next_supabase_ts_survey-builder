"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck } from "lucide-react";
import { submitResponse } from "@/app/s/[slug]/actions";
import { Button } from "@/components/ui/button";
import { isEmptyAnswer, validateAnswer } from "@/lib/surveys/questions";
import type { Answers, AnswerValue, PublicSurvey } from "@/lib/surveys/schema";
import { themeStyle } from "@/lib/surveys/theme";
import { QuestionField } from "./question-field";

/** The survey as respondents see it. In preview, answers are checked but never sent. */
export function SurveyForm({ survey, preview = false }: { survey: PublicSurvey; preview?: boolean }) {
  const { questions, settings, theme } = survey;
  const [answers, setAnswers] = useState<Record<string, AnswerValue | undefined>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState<"open" | "sending" | "done">("open");
  const startedAt = useRef(0);
  const responseId = useRef<string | null>(null);
  const doneHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { startedAt.current = Date.now(); }, []);
  useEffect(() => { if (status === "done") doneHeading.current?.focus(); }, [status]);

  const answered = questions.filter((question) => !isEmptyAnswer(answers[question.id])).length;
  const progress = questions.length ? Math.round((answered / questions.length) * 100) : 0;

  const setAnswer = (id: string, value: AnswerValue | undefined) => {
    setAnswers((current) => ({ ...current, [id]: value }));
    setErrors((current) => {
      if (!(id in current)) return current;
      return Object.fromEntries(Object.entries(current).filter(([key]) => key !== id));
    });
    setFormError("");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "sending") return;
    const found: Record<string, string> = {};
    for (const question of questions) {
      const message = validateAnswer(question, answers[question.id]);
      if (message) found[question.id] = message;
    }
    setErrors(found);
    const first = questions.find((question) => found[question.id]);
    if (first) {
      setFormError(Object.keys(found).length === 1 ? "One answer needs your attention." : `${Object.keys(found).length} answers need your attention.`);
      const field = document.getElementById(`q-${first.id}`);
      field?.scrollIntoView({ block: "start" });
      field?.querySelector<HTMLElement>("input, textarea, select")?.focus({ preventScroll: true });
      return;
    }
    const filled = Object.fromEntries(Object.entries(answers).filter(([, value]) => !isEmptyAnswer(value))) as Answers;
    if (Object.keys(filled).length === 0) return setFormError("Answer at least one question before submitting.");
    setFormError("");
    if (preview) return setStatus("done");

    setStatus("sending");
    // The same id is reused on retry, so a response can't be stored twice.
    responseId.current ??= crypto.randomUUID();
    try {
      const result = await submitResponse(survey.slug, responseId.current, filled, Math.round((Date.now() - startedAt.current) / 1000));
      if ("error" in result) {
        setFormError(result.error);
        setStatus("open");
      } else setStatus("done");
    } catch {
      setFormError("Your answers weren't sent. Check your connection and submit again.");
      setStatus("open");
    }
  };

  const restart = () => { setAnswers({}); setErrors({}); setStatus("open"); };

  return (
    <div className="flex flex-1 flex-col bg-(--survey-page) text-foreground" style={themeStyle(theme)}>
      {settings.showProgress && status !== "done" && (
        <div className="sticky top-0 z-20 h-1.5 bg-card" role="progressbar" aria-label="Questions answered" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      )}
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:py-14">
        {status === "done" ? (
          <div className="rounded-2xl border-t-6 border-primary bg-card px-6 py-14 text-center shadow-sm sm:px-10">
            <CircleCheck className="mx-auto size-11 text-primary" aria-hidden="true" />
            <h1 ref={doneHeading} tabIndex={-1} className="mt-4 text-3xl font-semibold tracking-tight outline-none wrap-anywhere">{settings.thankYouTitle || "Thank you!"}</h1>
            <p className="mt-2 whitespace-pre-line text-muted-foreground wrap-anywhere">{settings.thankYouMessage}</p>
            {preview && <Button variant="outline" className="mt-6" onClick={restart}>Back to the survey</Button>}
          </div>
        ) : (
          <form method="post" onSubmit={submit} noValidate className="overflow-hidden rounded-2xl border-t-6 border-primary bg-card shadow-sm">
            <header className="px-5 pt-8 pb-7 sm:px-10">
              <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">{survey.title || "Untitled survey"}</h1>
              {survey.description && <p className="mt-3 whitespace-pre-line text-muted-foreground wrap-anywhere">{survey.description}</p>}
              {questions.some((question) => question.required) && <p className="mt-4 text-sm text-muted-foreground"><span className="text-destructive">*</span> Required</p>}
            </header>
            <div className="divide-y border-y">
              {questions.map((question, index) => (
                <div key={question.id} className="px-5 py-7 sm:px-10">
                  <QuestionField question={question} number={settings.showNumbers ? index + 1 : undefined} value={answers[question.id]}
                    error={errors[question.id]} onChange={(value) => setAnswer(question.id, value)} />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4 px-5 py-6 sm:px-10">
              <Button size="lg" disabled={status === "sending" || questions.length === 0}>{status === "sending" ? "Sending…" : settings.submitLabel.trim() || "Submit"}</Button>
              <p role="alert" className="text-sm text-destructive">{formError}</p>
            </div>
          </form>
        )}
      </main>
      <footer className="px-4 pb-8 text-center text-sm text-(--survey-page-text)">
        Made with <a href="/" target="_blank" className="underline underline-offset-4">Survey Builder</a>, a free survey tool. Never share passwords or card details in a survey.
      </footer>
    </div>
  );
}
