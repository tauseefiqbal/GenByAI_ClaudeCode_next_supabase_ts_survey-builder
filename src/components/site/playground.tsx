"use client";

import { useState } from "react";
import { QuestionField } from "@/components/survey/question-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { QUESTION_META } from "@/lib/surveys/questions";
import type { AnswerValue, Question, QuestionType } from "@/lib/surveys/schema";
import { ACCENTS, themeStyle } from "@/lib/surveys/theme";
import { cn } from "@/lib/utils";

const base = { description: "", required: false };
const SAMPLES: Question[] = [
  { ...base, id: "demo-single", type: "single_choice", title: "Which session should we run again?", config: { options: [
    { id: "a", label: "Hands-on workshop" }, { id: "b", label: "Panel discussion" }, { id: "c", label: "Open Q&A" }] } },
  { ...base, id: "demo-rating", type: "rating", title: "How was the venue?", config: { max: 5 } },
  { ...base, id: "demo-scale", type: "linear_scale", title: "How likely are you to recommend us to a friend?", config: { min: 0, max: 10, minLabel: "Not likely", maxLabel: "Very likely" } },
  { ...base, id: "demo-yes", type: "yes_no", title: "Will you join us next year?", config: {} },
  { ...base, id: "demo-long", type: "long_text", title: "What is one thing we should change?", config: { placeholder: "Tell us in your own words" } },
];

/** A working slice of the builder: edits on the left, the live question on the right. */
export function Playground() {
  const [questions, setQuestions] = useState(SAMPLES);
  const [active, setActive] = useState<QuestionType>("single_choice");
  const [accent, setAccent] = useState(ACCENTS[0].value);
  const [answers, setAnswers] = useState<Record<string, AnswerValue | undefined>>({ "demo-single": "a" });
  const question = questions.find((entry) => entry.type === active)!;
  const patch = (change: Partial<Question>) =>
    setQuestions((list) => list.map((entry) => (entry.id === question.id ? { ...entry, ...change } : entry)));

  return (
    <div className="grid overflow-hidden rounded-2xl border bg-card shadow-[0_24px_60px_-30px_rgb(20_32_58/0.35)] md:grid-cols-[20rem_1fr]">
      <div className="grid content-start gap-6 border-b p-5 sm:p-6 md:border-r md:border-b-0">
        <div role="group" aria-label="Question type" className="flex flex-wrap gap-1.5 md:grid">
          {SAMPLES.map(({ type }) => {
            const { icon: Icon, label } = QUESTION_META[type];
            return (
              <button key={type} type="button" aria-pressed={type === active} onClick={() => setActive(type)}
                className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  type === active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                <Icon className="size-4 shrink-0" aria-hidden="true" />{label}
              </button>
            );
          })}
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="demo-title">Question</Label>
          <Input id="demo-title" value={question.title} maxLength={120} onChange={(event) => patch({ title: event.target.value })} />
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="demo-required">Required</Label>
          <Switch id="demo-required" checked={question.required} onCheckedChange={(required) => patch({ required })} />
        </div>
        <div role="group" aria-label="Accent color" className="flex gap-2.5">
          {ACCENTS.map(({ name, value }) => (
            <button key={value} type="button" aria-label={name} aria-pressed={value === accent} onClick={() => setAccent(value)}
              className="size-7 rounded-full ring-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-foreground" style={{ background: value }} />
          ))}
        </div>
      </div>
      <div className="flex min-h-96 items-center bg-(--survey-page) p-5 sm:p-10" style={themeStyle({ accent, background: "tint", font: "sans" })}>
        <div className="w-full rounded-xl border-t-6 border-primary bg-card p-5 text-foreground sm:p-8">
          <QuestionField question={question} value={answers[question.id]} onChange={(value) => setAnswers((all) => ({ ...all, [question.id]: value }))} />
        </div>
      </div>
    </div>
  );
}
