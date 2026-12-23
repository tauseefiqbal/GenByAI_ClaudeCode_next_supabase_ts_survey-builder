"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { createSurvey } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TEMPLATES } from "@/lib/surveys/templates";

export function CreateSurvey({ label = "Create survey" }: { label?: string }) {
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState("blank");
  const [pending, start] = useTransition();
  return (
    <Dialog>
      <DialogTrigger asChild><Button><Plus />{label}</Button></DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">Create a survey</DialogTitle>
          <DialogDescription>You can change everything later.</DialogDescription>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={(event) => {
          event.preventDefault();
          start(async () => {
            const result = await createSurvey({ title, template });
            if (result?.error) toast.error(result.error);
          });
        }}>
          <div className="grid gap-1.5">
            <Label htmlFor="survey-title">Title</Label>
            <Input id="survey-title" value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)}
              placeholder={TEMPLATES.find((entry) => entry.id === template)?.title || "Untitled survey"} />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Start with</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {TEMPLATES.map(({ id, name, hint }) => (
                <label key={id} className="cursor-pointer rounded-lg border p-3 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                  <input type="radio" name="template" className="sr-only" checked={template === id} onChange={() => setTemplate(id)} />
                  <span className="block font-medium">{name}</span><span className="text-muted-foreground">{hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Button size="lg" disabled={pending}>{pending ? "Creating…" : "Create survey"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
