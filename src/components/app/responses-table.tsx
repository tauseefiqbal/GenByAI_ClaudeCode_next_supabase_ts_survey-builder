"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteResponse } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ResponseRow } from "@/lib/surveys/csv";
import { formatAnswer, formatDuration } from "@/lib/surveys/questions";
import type { Question } from "@/lib/surveys/schema";
import { ConfirmDialog } from "./confirm-dialog";
import { LocalTime } from "./local-time";

export function ResponsesTable({ rows, questions }: { rows: ResponseRow[]; questions: Question[] }) {
  const [open, setOpen] = useState<ResponseRow | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const remove = () => start(async () => {
    if (!open) return;
    const result = await deleteResponse(open.id);
    if ("error" in result) toast.error(result.error);
    else { setOpen(null); toast.success("Response deleted"); }
  });
  return (
    <>
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="px-4">Submitted</TableHead>
              {questions.map((question) => <TableHead key={question.id} className="max-w-56 truncate" title={question.title}>{question.title}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className="cursor-pointer" onClick={() => setOpen(row)}>
                <TableCell className="px-4">
                  <button type="button" className="rounded font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"><LocalTime value={row.submitted_at} time /></button>
                </TableCell>
                {questions.map((question) => <TableCell key={question.id} className="max-w-56 truncate">{formatAnswer(question, row.answers[question.id]) || <span className="text-muted-foreground">No answer</span>}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        {open && (
          <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle className="text-xl">Response</DialogTitle>
              <DialogDescription><LocalTime value={open.submitted_at} time />{open.duration_seconds !== null && `, took ${formatDuration(open.duration_seconds)}`}</DialogDescription>
            </DialogHeader>
            <dl className="grid grid-cols-1 gap-4">
              {questions.map((question) => (
                <div key={question.id} className="border-t pt-3">
                  <dt className="text-muted-foreground wrap-anywhere">{question.title}</dt>
                  <dd className="mt-1 text-base whitespace-pre-line wrap-anywhere">{formatAnswer(question, open.answers[question.id]) || <span className="text-muted-foreground">No answer</span>}</dd>
                </div>
              ))}
            </dl>
            <Button variant="destructive" className="justify-self-start" disabled={pending} onClick={() => setConfirming(true)}><Trash2 />{pending ? "Deleting…" : "Delete response"}</Button>
          </DialogContent>
        )}
      </Dialog>
      <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Delete this response?" action="Delete response"
        description="It will be removed from your results and exports. This can't be undone." onConfirm={remove} />
    </>
  );
}
