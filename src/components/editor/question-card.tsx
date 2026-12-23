"use client";

import { useId } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, Copy, GripVertical, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { changeType, newOption, QUESTION_META } from "@/lib/surveys/questions";
import { isChoice, QUESTION_TYPES, type Question, type QuestionConfig, type QuestionType } from "@/lib/surveys/schema";
import { cn } from "@/lib/utils";

type Props = {
  question: Question; number: number; open: boolean; typeLocked: boolean;
  onToggle: () => void; onChange: (question: Question) => void; onDuplicate: () => void; onDelete: () => void;
};

export function QuestionCard({ question, number, open, typeLocked, onToggle, onChange, onDuplicate, onDelete }: Props) {
  const id = useId();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: question.id });
  const { icon: Icon, label } = QUESTION_META[question.type];
  const patch = (change: Partial<Question>) => onChange({ ...question, ...change });
  const patchConfig = (change: QuestionConfig) => patch({ config: { ...question.config, ...change } });

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("rounded-xl border bg-card", open && "border-ring", isDragging && "relative z-10 shadow-xl")}>
      <div className="flex items-center gap-1 p-2 pr-3">
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Move question ${number}`}
          className="flex size-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing">
          <GripVertical className="size-4" />
        </button>
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={`${id}-body`}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className={cn("min-w-0 flex-1 truncate font-medium", !question.title && "text-muted-foreground")}>
            {number}. {question.title || "Untitled question"}{question.required && <span className="text-destructive"> *</span>}
          </span>
          <span className="hidden text-sm text-muted-foreground sm:block">{label}</span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div id={`${id}-body`} className="grid grid-cols-1 gap-5 border-t p-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
            <div className="grid content-start gap-1.5">
              <Label htmlFor={`${id}-title`}>Question</Label>
              <Textarea id={`${id}-title`} rows={1} maxLength={500} value={question.title} autoFocus={!question.title} placeholder="What do you want to ask?"
                className="min-h-10 resize-none" onChange={(event) => patch({ title: event.target.value.replace(/\n/g, " ") })} />
            </div>
            <div className="grid content-start gap-1.5">
              <Label htmlFor={`${id}-type`}>Type</Label>
              <Select value={question.type} disabled={typeLocked} onValueChange={(type) => onChange(changeType(question, type as QuestionType))}>
                <SelectTrigger id={`${id}-type`} className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QUESTION_TYPES.map((type) => <SelectItem key={type} value={type}>{QUESTION_META[type].label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-help`}>Help text (optional)</Label>
            <Textarea id={`${id}-help`} rows={1} maxLength={1000} value={question.description} className="min-h-10 resize-none" onChange={(event) => patch({ description: event.target.value })} />
          </div>
          {isChoice(question.type) && <OptionsEditor question={question} onChange={(options) => patchConfig({ options })} />}
          <ConfigFields id={id} question={question} onChange={patchConfig} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div className="flex items-center gap-2.5">
              <Switch id={`${id}-required`} checked={question.required} onCheckedChange={(required) => patch({ required })} />
              <Label htmlFor={`${id}-required`}>Required</Label>
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" onClick={onDuplicate}><Copy />Duplicate</Button>
              <Button variant="ghost" className="text-destructive hover:bg-destructive/8 hover:text-destructive" onClick={onDelete}><Trash2 />Delete</Button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

type Options = NonNullable<QuestionConfig["options"]>;
const MAX_OPTIONS = 100;

function OptionsEditor({ question, onChange }: { question: Question; onChange: (options: Options) => void }) {
  const options = question.config.options ?? [];
  const inputId = (optionId: string) => `option-${question.id}-${optionId}`;
  const focus = (optionId: string) => requestAnimationFrame(() => document.getElementById(inputId(optionId))?.focus());
  const addAfter = (index: number) => {
    if (options.length >= MAX_OPTIONS) return;
    const option = newOption("");
    onChange(options.toSpliced(index + 1, 0, option));
    focus(option.id);
  };
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">Options</legend>
      {options.map((option, index) => (
        <div key={option.id} className="flex items-center gap-1">
          <Input id={inputId(option.id)} aria-label={`Option ${index + 1}`} value={option.label} maxLength={300} placeholder={`Option ${index + 1}`}
            onChange={(event) => onChange(options.with(index, { ...option, label: event.target.value }))}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); addAfter(index); }
            }}
            onPaste={(event) => {
              // Pasting a list fills one option per line.
              const lines = event.clipboardData.getData("text").split(/\r?\n/).map((text) => text.trim().slice(0, 300)).filter(Boolean);
              if (lines.length < 2) return;
              event.preventDefault();
              const added = lines.slice(option.label ? 0 : 1).map(newOption);
              const first = option.label ? option : { ...option, label: lines[0] };
              onChange(options.toSpliced(index, 1, first, ...added).slice(0, MAX_OPTIONS));
            }} />
          <Button variant="ghost" size="icon" aria-label={`Remove option ${index + 1}`} disabled={options.length <= 2} onClick={() => onChange(options.toSpliced(index, 1))}><X /></Button>
        </div>
      ))}
      <Button variant="ghost" className="justify-self-start text-primary" disabled={options.length >= MAX_OPTIONS} onClick={() => addAfter(options.length - 1)}><Plus />Add option</Button>
    </fieldset>
  );
}

function NumberSelect({ id, label, value, values, onChange }: { id: string; label: string; value: number; values: number[]; onChange: (value: number) => void }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
        <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
        <SelectContent>{values.map((entry) => <SelectItem key={entry} value={String(entry)}>{entry}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

function ConfigFields({ id, question, onChange }: { id: string; question: Question; onChange: (config: QuestionConfig) => void }) {
  const { config, type } = question;
  const text = (key: "minLabel" | "maxLabel" | "placeholder", label: string, maxLength: number) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`${id}-${key}`}>{label}</Label>
      <Input id={`${id}-${key}`} value={config[key] ?? ""} maxLength={maxLength} onChange={(event) => onChange({ [key]: event.target.value })} />
    </div>
  );
  const limit = (key: "min" | "max", label: string) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`${id}-${key}`}>{label}</Label>
      <Input id={`${id}-${key}`} type="number" step="any" min={-1e15} max={1e15} defaultValue={config[key] ?? ""}
        onChange={(event) => onChange({ [key]: Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : undefined })} />
    </div>
  );
  switch (type) {
    case "rating":
      return <div className="sm:w-48"><NumberSelect id={`${id}-stars`} label="Number of stars" value={config.max ?? 5} values={[3, 4, 5, 6, 7, 8, 9, 10]} onChange={(max) => onChange({ max })} /></div>;
    case "linear_scale":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <NumberSelect id={`${id}-from`} label="From" value={config.min ?? 0} values={[0, 1]} onChange={(min) => onChange({ min })} />
          <NumberSelect id={`${id}-to`} label="To" value={config.max ?? 10} values={[2, 3, 4, 5, 6, 7, 8, 9, 10]} onChange={(max) => onChange({ max })} />
          {text("minLabel", "Label for the lowest value", 100)}
          {text("maxLabel", "Label for the highest value", 100)}
        </div>
      );
    case "number":
      return <div className="grid gap-4 sm:grid-cols-3">{limit("min", "Minimum (optional)")}{limit("max", "Maximum (optional)")}{text("placeholder", "Placeholder (optional)", 200)}</div>;
    case "short_text":
    case "long_text":
    case "email":
      return text("placeholder", "Placeholder (optional)", 200);
    default:
      return null;
  }
}
