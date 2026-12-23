"use client";

import { Star } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { scaleValues } from "@/lib/surveys/questions";
import type { AnswerValue, Question } from "@/lib/surveys/schema";
import { cn } from "@/lib/utils";

type Props = {
  question: Question;
  value: AnswerValue | undefined;
  onChange: (value: AnswerValue | undefined) => void;
  error?: string | null;
  number?: number;
};

const optionRow =
  "flex cursor-pointer items-center gap-3 rounded-lg border border-input bg-card px-3.5 py-2.5 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary/8 has-focus-visible:ring-3 has-focus-visible:ring-ring/40";

/** Renders one question, whatever its type. Shared by public surveys, preview and the home page demo. */
export function QuestionField({ question, value, onChange, error, number }: Props) {
  const id = `q-${question.id}`;
  const describedBy = [question.description && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const grouped = ["single_choice", "multiple_choice", "rating", "linear_scale", "yes_no"].includes(question.type);
  const heading = (
    <>
      {number !== undefined && <span className="mr-2 font-normal text-muted-foreground tabular-nums">{number}.</span>}
      {question.title || "Untitled question"}
      {question.required && <span className="text-destructive" aria-hidden="true"> *</span>}
      {question.required && <span className="sr-only"> (required)</span>}
    </>
  );
  const headingClass = "font-heading text-lg leading-snug font-medium wrap-anywhere";
  const control = {
    id: `${id}-input`, "aria-describedby": describedBy, "aria-invalid": Boolean(error), "aria-required": question.required,
  };
  const Group = grouped ? "fieldset" : "div";

  return (
    <Group id={id} className="min-w-0 scroll-mt-24" {...(grouped ? { "aria-describedby": describedBy, "aria-invalid": Boolean(error) } : {})}>
      {grouped
        ? <legend className={headingClass}>{heading}</legend>
        : <label htmlFor={control.id} className={cn(headingClass, "block")}>{heading}</label>}
      {question.description && (
        <p id={`${id}-hint`} className="mt-1 text-sm whitespace-pre-line text-muted-foreground wrap-anywhere">{question.description}</p>
      )}
      <div className="mt-3"><Control question={question} value={value} onChange={onChange} name={id} control={control} /></div>
      <div className="flex items-center justify-between gap-4">
        {error ? <p id={`${id}-error`} className="mt-2 text-sm text-destructive">{error}</p> : <span />}
        {grouped && question.type !== "multiple_choice" && !question.required && value !== undefined && (
          <button type="button" onClick={() => onChange(undefined)}
            className="mt-2 rounded text-sm text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40">
            Clear answer
          </button>
        )}
      </div>
    </Group>
  );
}

type ControlProps = Pick<Props, "question" | "value" | "onChange"> & {
  name: string;
  control: { id: string; "aria-describedby"?: string; "aria-invalid": boolean; "aria-required": boolean };
};

function Control({ question, value, onChange, name, control }: ControlProps) {
  const { config } = question;
  const text = typeof value === "string" ? value : "";
  const placeholder = config.placeholder || undefined;

  switch (question.type) {
    case "short_text":
      return <Input {...control} value={text} maxLength={500} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
    case "email":
      return <Input {...control} type="email" autoComplete="email" value={text} maxLength={254} placeholder={placeholder ?? "name@example.com"} onChange={(e) => onChange(e.target.value)} />;
    case "long_text":
      return <Textarea {...control} rows={4} value={text} maxLength={5000} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
    case "date":
      return <Input {...control} type="date" className="w-auto" value={text} max="9999-12-31" onChange={(e) => onChange(e.target.value)} />;
    case "number":
      return (
        <Input {...control} type="number" step="any" className="max-w-56" min={config.min} max={config.max} placeholder={placeholder}
          defaultValue={typeof value === "number" ? value : ""}
          // Unreadable input such as "1e" becomes NaN so validation can point it out.
          onChange={(e) => onChange(e.target.value === "" && !e.target.validity.badInput ? undefined : e.target.valueAsNumber)} />
      );
    case "dropdown":
      return (
        <select {...control} value={text} onChange={(e) => onChange(e.target.value || undefined)}
          className="h-10 w-full max-w-md rounded-lg border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive md:text-sm">
          <option value="">Choose an option</option>
          {config.options?.map((option) => <option key={option.id} value={option.id}>{option.label || "Empty option"}</option>)}
        </select>
      );
    case "single_choice":
      return (
        <div className="grid gap-2">
          {config.options?.map((option) => (
            <label key={option.id} className={optionRow}>
              <input type="radio" name={name} className="size-4 shrink-0 accent-primary outline-none" checked={value === option.id} onChange={() => onChange(option.id)} />
              <span className="min-w-0 wrap-anywhere">{option.label || "Empty option"}</span>
            </label>
          ))}
        </div>
      );
    case "multiple_choice": {
      const selected = Array.isArray(value) ? value : [];
      return (
        <div className="grid gap-2">
          {config.options?.map((option) => (
            <label key={option.id} className={optionRow}>
              <input type="checkbox" className="size-4 shrink-0 accent-primary outline-none" checked={selected.includes(option.id)}
                onChange={(e) => onChange(e.target.checked ? [...selected, option.id] : selected.filter((entry) => entry !== option.id))} />
              <span className="min-w-0 wrap-anywhere">{option.label || "Empty option"}</span>
            </label>
          ))}
        </div>
      );
    }
    case "yes_no":
      return (
        <div className="grid max-w-md grid-cols-2 gap-2">
          {[true, false].map((option) => (
            <label key={String(option)} className={optionRow}>
              <input type="radio" name={name} className="size-4 accent-primary outline-none" checked={value === option} onChange={() => onChange(option)} />
              {option ? "Yes" : "No"}
            </label>
          ))}
        </div>
      );
    case "rating":
      return (
        <div className="-ml-1 flex flex-wrap">
          {scaleValues(question).map((step) => {
            const filled = typeof value === "number" && step <= value;
            return (
              <label key={step} className="cursor-pointer rounded-lg p-1 has-focus-visible:ring-3 has-focus-visible:ring-ring/40">
                <input type="radio" name={name} className="sr-only" checked={value === step} onChange={() => onChange(step)} aria-label={`${step} ${step === 1 ? "star" : "stars"}`} />
                <Star className={cn("size-8 transition-colors", filled ? "fill-primary text-primary" : "text-input hover:text-primary")} strokeWidth={1.5} aria-hidden="true" />
              </label>
            );
          })}
        </div>
      );
    case "linear_scale":
      return (
        <div className="w-fit max-w-full">
          <div className="flex flex-wrap gap-1.5">
            {scaleValues(question).map((step) => (
              <label key={step} className="flex h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg border border-input bg-card px-2 tabular-nums transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/40">
                <input type="radio" name={name} className="sr-only" checked={value === step} onChange={() => onChange(step)} />
                {step}
              </label>
            ))}
          </div>
          {(config.minLabel || config.maxLabel) && (
            <div className="mt-2 flex justify-between gap-6 text-sm text-muted-foreground"><span>{config.minLabel}</span><span className="text-right">{config.maxLabel}</span></div>
          )}
        </div>
      );
  }
}
