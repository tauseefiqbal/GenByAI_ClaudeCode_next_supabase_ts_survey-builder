"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Copy, Eye, Link2, MoreHorizontal, Pencil, Power, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteSurvey, duplicateSurvey, publishSurvey, unpublishSurvey, type ActionResult } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { surveyUrl } from "@/lib/env";
import type { SurveyOverview } from "@/lib/surveys/data";
import type { SurveyStatus } from "@/lib/surveys/schema";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "./confirm-dialog";
import { LocalTime } from "./local-time";

export function StatusBadge({ status }: { status: SurveyStatus }) {
  const live = status === "published";
  return (
    <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", live ? "bg-[#e2f4ee] text-[#0b5c4b]" : "bg-muted text-muted-foreground")}>
      <span className={cn("size-1.5 rounded-full", live ? "bg-[#12866f]" : "border border-current")} aria-hidden="true" />
      {live ? "Published" : "Draft"}
    </span>
  );
}

const plural = (count: number, word: string) => `${count.toLocaleString("en")} ${word}${count === 1 ? "" : "s"}`;

export function SurveyList({ surveys }: { surveys: SurveyOverview[] }) {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {surveys.map((survey) => (
        <li key={survey.id} className="relative flex items-center gap-4 p-4 transition-colors hover:bg-muted/60 sm:px-5">
          <div className="min-w-0 flex-1">
            <Link href={survey.response_count ? `/surveys/${survey.id}/analytics` : `/surveys/${survey.id}/edit`}
              className="font-medium outline-none wrap-anywhere after:absolute after:inset-0 focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
              {survey.title || "Untitled survey"}
            </Link>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {plural(survey.question_count, "question")}, edited <LocalTime value={survey.updated_at} />
            </p>
          </div>
          <p className="hidden text-right text-sm tabular-nums sm:block">{plural(survey.response_count, "response")}</p>
          <div className="flex w-24 justify-end"><StatusBadge status={survey.status} /></div>
          <SurveyMenu survey={survey} />
        </li>
      ))}
    </ul>
  );
}

function SurveyMenu({ survey }: { survey: SurveyOverview }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const live = survey.status === "published";
  const run = (action: (id: string) => Promise<ActionResult>, done: string) => start(async () => {
    const result = await action(survey.id);
    if ("error" in result) toast.error(result.error);
    else toast.success(done);
  });
  return (
    <div className="relative z-10">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" disabled={pending} aria-label={`Actions for ${survey.title || "Untitled survey"}`}><MoreHorizontal /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem asChild><Link href={`/surveys/${survey.id}/edit`}><Pencil />Edit</Link></DropdownMenuItem>
          <DropdownMenuItem asChild><Link href={`/surveys/${survey.id}/preview`}><Eye />Preview</Link></DropdownMenuItem>
          {live && (
            <DropdownMenuItem onSelect={() => navigator.clipboard.writeText(surveyUrl(survey.slug)).then(
              () => toast.success("Link copied"), () => toast.error("Couldn't copy the link. Open Share to copy it by hand."))}>
              <Link2 />Copy link
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => (live ? run(unpublishSurvey, "Survey unpublished") : run(publishSurvey, "Survey published"))}>
            <Power />{live ? "Unpublish" : "Publish"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => run(duplicateSurvey, "Survey duplicated")}><Copy />Duplicate</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}><Trash2 />Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Delete this survey?" action="Delete survey"
        description={`"${survey.title || "Untitled survey"}" and its ${plural(survey.response_count, "response")} will be deleted. This can't be undone.`}
        onConfirm={() => run(deleteSurvey, "Survey deleted")} />
    </div>
  );
}
