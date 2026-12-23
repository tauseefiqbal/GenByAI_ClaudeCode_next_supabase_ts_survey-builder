"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Mail } from "lucide-react";
import { toast } from "sonner";
import { publishSurvey, unpublishSurvey } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = { id: string; title: string; url: string; live: boolean; issues: string[] };

export function SharePanel({ id, title, url, live, issues }: Props) {
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const toggle = () => start(async () => {
    const result = await (live ? unpublishSurvey : publishSurvey)(id);
    if ("error" in result) toast.error(result.error);
    else toast.success(live ? "Survey unpublished" : "Your survey is live");
  });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the link and copy it by hand.");
    }
  };

  if (!live) {
    return (
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Publish to get a link</h2>
        <p className="mt-1 text-muted-foreground">Once published, anyone with the link can answer. You can unpublish at any time.</p>
        {issues.length > 0 && (
          <div className="mt-5 rounded-lg bg-muted p-4">
            <h3 className="font-medium">Before you publish</h3>
            <ul className="mt-1.5 list-disc pl-5 text-sm">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>
          </div>
        )}
        <div className="mt-5">
          {issues.length ? <Button asChild><Link href={`/surveys/${id}/edit`}>Finish editing</Link></Button>
            : <Button onClick={toggle} disabled={pending}>{pending ? "Publishing…" : "Publish"}</Button>}
        </div>
      </section>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-6">
      <section className="rounded-xl border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Share your survey</h2>
        <p className="mt-1 text-muted-foreground">Anyone with this link can answer. They don&apos;t need an account.</p>
        <Label htmlFor="survey-link" className="mt-5 mb-1.5">Survey link</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input id="survey-link" readOnly value={url} onFocus={(event) => event.target.select()} />
          <Button className="h-10" onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? "Copied" : "Copy link"}</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="outline"><a href={url} target="_blank" rel="noreferrer"><ExternalLink />Open survey</a></Button>
          <Button asChild variant="outline"><a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`Please answer this survey: ${url}`)}`}><Mail />Send by email</a></Button>
        </div>
      </section>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-5 sm:p-6">
        <div><h2 className="text-lg font-semibold">Stop collecting responses</h2><p className="text-muted-foreground">The link stops working. Responses you have are kept, and publishing again brings the same link back.</p></div>
        <Button variant="outline" onClick={toggle} disabled={pending}>{pending ? "Unpublishing…" : "Unpublish"}</Button>
      </section>
    </div>
  );
}
