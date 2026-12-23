"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type CollisionDetection, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Check, CloudAlert, Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { publishSurvey, saveSurvey } from "@/app/(app)/actions";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import type { Survey } from "@/lib/surveys/data";
import { createQuestion, newOption, QUESTION_META } from "@/lib/surveys/questions";
import { getPublishIssues, QUESTION_TYPES, type Question, type QuestionType, type SurveyContent } from "@/lib/surveys/schema";
import { DesignPanel } from "./design-panel";
import { QuestionCard } from "./question-card";

type SaveState = { kind: "saved" | "dirty" | "saving" } | { kind: "error"; message: string; conflict?: boolean };

/**
 * An open card is far taller than a closed one, so comparing centers picks the
 * wrong neighbour. Use the card under the pointer or, from the keyboard, the
 * card whose top or bottom edge lines up.
 */
const nearestCard: CollisionDetection = ({ collisionRect, droppableRects, droppableContainers, pointerCoordinates }) => {
  const distances = droppableContainers.flatMap(({ id }) => {
    const rect = droppableRects.get(id);
    if (!rect) return [];
    const distance = pointerCoordinates
      ? Math.max(rect.top - pointerCoordinates.y, pointerCoordinates.y - rect.bottom, 0)
      : Math.min(Math.abs(rect.top - collisionRect.top), Math.abs(rect.bottom - collisionRect.bottom));
    return [{ id, distance }];
  });
  return distances.sort((a, b) => a.distance - b.distance).map(({ id }) => ({ id }));
};

export function SurveyEditor({ survey, responseCount }: { survey: Survey; responseCount: number }) {
  const router = useRouter();
  const live = survey.status === "published";
  const [content, setContent] = useState<SurveyContent>(() => ({
    title: survey.title, description: survey.description, theme: survey.theme, settings: survey.settings, questions: survey.questions,
  }));
  const [state, setState] = useState<SaveState>({ kind: "saved" });
  const [selected, setSelected] = useState<string | null>(survey.questions[0]?.id ?? null);
  const [deleting, setDeleting] = useState<Question | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [storedIds] = useState(() => new Set(survey.questions.map((question) => question.id)));

  const latest = useRef(content);
  const saved = useRef(content);
  const version = useRef(survey.version);
  const running = useRef<Promise<boolean> | null>(null);

  const update = useCallback((change: (current: SurveyContent) => SurveyContent) => {
    latest.current = change(latest.current);
    setContent(latest.current);
    setState((current) => (current.kind === "error" && current.conflict ? current : { kind: "dirty" }));
  }, []);

  /** Saves until nothing is pending. Only one save runs at a time, so versions stay in step. */
  const save = useCallback((): Promise<boolean> => {
    running.current ??= (async () => {
      setState({ kind: "saving" });
      try {
        while (saved.current !== latest.current) {
          const snapshot = latest.current;
          const result = await saveSurvey(survey.id, version.current, snapshot);
          if ("error" in result) {
            setState({ kind: "error", message: result.error, conflict: result.conflict });
            return false;
          }
          version.current = result.version;
          saved.current = snapshot;
          if (live) break;
        }
        setState({ kind: saved.current === latest.current ? "saved" : "dirty" });
        return true;
      } catch {
        setState({ kind: "error", message: "Couldn't save. Check your connection and try again." });
        return false;
      } finally {
        running.current = null;
      }
    })();
    return running.current;
  }, [survey.id, live]);

  // Drafts save by themselves. Changes to a live survey wait for an explicit save.
  useEffect(() => {
    if (live || state.kind !== "dirty") return;
    const timer = setTimeout(save, 1200);
    return () => clearTimeout(timer);
  }, [content, state.kind, live, save]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  const unsaved = state.kind !== "saved";
  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Links inside the app don't trigger beforeunload, so handle them here.
    const onClick = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest("a") : null;
      if (!anchor || anchor.target === "_blank" || event.ctrlKey || event.metaKey) return;
      if (!live) {
        // Drafts: finish saving, then continue. A failed save keeps the editor open with its error.
        event.preventDefault();
        event.stopPropagation();
        void save().then((ok) => { if (ok) router.push(anchor.pathname + anchor.search); });
      } else if (!window.confirm("Leave without saving your latest changes?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved, live, save, router]);

  const setQuestions = useCallback((change: (questions: Question[]) => Question[]) =>
    update((current) => ({ ...current, questions: change(current.questions) })), [update]);

  const addQuestion = (type: QuestionType) => {
    const question = createQuestion(type);
    setQuestions((list) => [...list, question]);
    setSelected(question.id);
  };
  const duplicate = (question: Question) => {
    const copy: Question = {
      ...question, id: crypto.randomUUID(),
      config: { ...question.config, ...(question.config.options ? { options: question.config.options.map((option) => newOption(option.label)) } : {}) },
    };
    setQuestions((list) => list.toSpliced(list.findIndex((entry) => entry.id === question.id) + 1, 0, copy));
    setSelected(copy.id);
  };
  const remove = (question: Question) => setQuestions((list) => list.filter((entry) => entry.id !== question.id));
  const hasAnswers = (question: Question) => responseCount > 0 && storedIds.has(question.id);

  const publish = async () => {
    const [issue] = getPublishIssues(latest.current);
    if (issue) {
      if (issue.questionId) setSelected(issue.questionId);
      toast.error(issue.message);
      return;
    }
    setPublishing(true);
    try {
      if (!(await save())) return;
      const result = await publishSurvey(survey.id);
      if ("error" in result) toast.error(result.error);
      else {
        toast.success("Your survey is live");
        router.push(`/surveys/${survey.id}/share`);
      }
    } catch {
      toast.error("Couldn't publish. Check your connection and try again.");
    } finally {
      setPublishing(false);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setQuestions((list) => arrayMove(list, list.findIndex((q) => q.id === active.id), list.findIndex((q) => q.id === over.id)));
  };

  return (
    <div>
      <div className="sticky top-0 z-30 -mx-4 mb-5 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b bg-muted px-4 py-2.5 sm:-mx-6 sm:px-6">
        <SaveStatus state={state} live={live} />
        <div className="flex gap-2">
          {(live || state.kind === "error") && !(state.kind === "error" && state.conflict) && (
            <Button variant={live ? "default" : "outline"} disabled={!unsaved || state.kind === "saving"} onClick={() => void save()}>{live ? "Save changes" : "Try again"}</Button>
          )}
          {state.kind === "error" && state.conflict && <Button onClick={() => window.location.reload()}>Reload</Button>}
          {!live && <Button disabled={publishing} onClick={publish}>{publishing ? "Publishing…" : "Publish"}</Button>}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid min-w-0 grid-cols-1 gap-4">
          <section aria-label="Survey details" className="grid grid-cols-1 gap-1 rounded-xl border border-t-6 border-t-(--accent-preview) bg-card p-5" style={{ "--accent-preview": content.theme.accent } as React.CSSProperties}>
            <Textarea aria-label="Survey title" rows={1} maxLength={200} value={content.title} placeholder="Survey title"
              onChange={(event) => update((current) => ({ ...current, title: event.target.value.replace(/\n/g, " ") }))}
              className="min-h-0 resize-none border-transparent px-2 font-heading text-2xl font-semibold hover:border-input md:text-2xl" />
            <Textarea aria-label="Survey description" rows={1} maxLength={2000} value={content.description} placeholder="Add a description (optional)"
              onChange={(event) => update((current) => ({ ...current, description: event.target.value }))}
              className="min-h-0 resize-none border-transparent px-2 hover:border-input" />
          </section>

          {responseCount > 0 && (
            <p className="rounded-lg bg-secondary px-4 py-3 text-sm">
              This survey has responses, so the type of existing questions is locked. Deleting a question also deletes its answers.
            </p>
          )}

          <DndContext id="questions" sensors={sensors} collisionDetection={nearestCard} onDragEnd={onDragEnd}>
            <SortableContext items={content.questions} strategy={verticalListSortingStrategy}>
              <ol className="grid grid-cols-1 gap-3">
                {content.questions.map((question, index) => (
                  <QuestionCard key={question.id} question={question} number={index + 1} open={selected === question.id}
                    typeLocked={hasAnswers(question)}
                    onToggle={() => setSelected((current) => (current === question.id ? null : question.id))}
                    onChange={(next) => setQuestions((list) => list.map((entry) => (entry.id === next.id ? next : entry)))}
                    onDuplicate={() => duplicate(question)}
                    onDelete={() => (hasAnswers(question) ? setDeleting(question) : remove(question))} />
                ))}
              </ol>
            </SortableContext>
          </DndContext>

          {content.questions.length === 0 && (
            <p className="rounded-xl border border-dashed border-input px-6 py-10 text-center text-muted-foreground">No questions yet. Add your first one below.</p>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button size="lg" variant="outline" className="border-dashed border-input bg-card"><Plus />Add question</Button></DropdownMenuTrigger>
            <DropdownMenuContent className="grid w-72 sm:w-md sm:grid-cols-2">
              {QUESTION_TYPES.map((type) => {
                const { icon: Icon, label } = QUESTION_META[type];
                return <DropdownMenuItem key={type} className="py-2" onSelect={() => addQuestion(type)}><Icon />{label}</DropdownMenuItem>;
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <DesignPanel theme={content.theme} settings={content.settings}
          onTheme={(change) => update((current) => ({ ...current, theme: { ...current.theme, ...change } }))}
          onSettings={(change) => update((current) => ({ ...current, settings: { ...current.settings, ...change } }))} />
      </div>

      <ConfirmDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)} title="Delete this question?" action="Delete question"
        description="Its answers will be deleted too, once this change is saved. This can't be undone."
        onConfirm={() => deleting && remove(deleting)} />
    </div>
  );
}

function SaveStatus({ state, live }: { state: SaveState; live: boolean }) {
  return (
    <p role="status" className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
      {state.kind === "saved" && <><Check className="size-4" />Saved</>}
      {state.kind === "saving" && <><Loader2 className="size-4 animate-spin" />Saving…</>}
      {state.kind === "dirty" && (live ? "Unsaved changes. They go live when you save." : "Unsaved changes")}
      {state.kind === "error" && <span className="flex items-center gap-2 text-destructive"><CloudAlert className="size-4 shrink-0" />{state.message}</span>}
    </p>
  );
}
