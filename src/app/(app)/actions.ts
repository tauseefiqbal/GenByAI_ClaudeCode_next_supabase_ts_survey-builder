"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { profileSchema, type ProfileInput } from "@/lib/auth-schema";
import { getSurvey } from "@/lib/surveys/data";
import { getPublishIssues, surveyContentSchema, themeSchema, settingsSchema, type SurveyContent } from "@/lib/surveys/schema";
import { TEMPLATES } from "@/lib/surveys/templates";

export type ActionResult = { ok: true } | { error: string };
const FAILED = { error: "That didn't work. Try again in a moment." };
const id = z.uuid();

function fail(error: { code?: string; message: string }): { error: string } {
  console.error("Survey action failed", error.code, error.message);
  return FAILED;
}
const refreshAll = () => revalidatePath("/", "layout");

export async function createSurvey(input: { title: string; template: string }): Promise<{ error: string }> {
  const title = z.string().trim().max(200).safeParse(input.title);
  const template = TEMPLATES.find((entry) => entry.id === input.template);
  if (!title.success || !template) return { error: "Check the title and try again." };
  const { supabase } = await requireUser();
  const name = title.data || template.title || "Untitled survey";
  const { data, error } = await supabase.from("surveys").insert({ title: name }).select("id,version").single();
  if (error) return fail(error);
  const questions = template.build();
  if (questions.length) {
    const saved = await supabase.rpc("save_survey", {
      p_survey_id: data.id, p_version: data.version, p_title: name, p_description: template.description,
      p_theme: themeSchema.parse({}), p_settings: settingsSchema.parse({}), p_questions: questions,
    });
    if (saved.error) return fail(saved.error);
  }
  refreshAll();
  redirect(`/surveys/${data.id}/edit`);
}

export type SaveResult = { version: number } | { error: string; conflict?: boolean };

export async function saveSurvey(surveyId: string, version: number, input: SurveyContent): Promise<SaveResult> {
  const parsed = surveyContentSchema.safeParse(input);
  if (!id.safeParse(surveyId).success || !z.int().safeParse(version).success || !parsed.success) {
    return { error: "Some of this survey is too long or not valid. Check your latest change." };
  }
  const { supabase } = await requireUser();
  const current = await supabase.from("surveys").select("status").eq("id", surveyId).maybeSingle();
  if (current.error) return fail(current.error);
  if (!current.data) return { error: "This survey no longer exists." };
  const [issue] = current.data.status === "published" ? getPublishIssues(parsed.data) : [];
  if (issue) return { error: issue.message };

  const { title, description, theme, settings, questions } = parsed.data;
  const { data, error } = await supabase.rpc("save_survey", {
    p_survey_id: surveyId, p_version: version, p_title: title, p_description: description,
    p_theme: theme, p_settings: settings, p_questions: questions,
  });
  if (error?.code === "PT409") {
    return { conflict: true, error: "This survey was changed in another tab. Reload to get the latest version." };
  }
  if (error) return fail(error);
  refreshAll();
  return { version: data as number };
}

export async function publishSurvey(surveyId: string): Promise<ActionResult> {
  const [issue] = getPublishIssues(await getSurvey(surveyId));
  if (issue) return { error: issue.message };
  return setStatus(surveyId, "published");
}

export async function unpublishSurvey(surveyId: string): Promise<ActionResult> {
  return setStatus(surveyId, "draft");
}

async function setStatus(surveyId: string, status: "draft" | "published"): Promise<ActionResult> {
  if (!id.safeParse(surveyId).success) return FAILED;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("surveys").update({ status }).eq("id", surveyId);
  if (error) return fail(error);
  refreshAll();
  return { ok: true };
}

export async function duplicateSurvey(surveyId: string): Promise<ActionResult> {
  if (!id.safeParse(surveyId).success) return FAILED;
  const { supabase } = await requireUser();
  const { error } = await supabase.rpc("duplicate_survey", { p_survey_id: surveyId });
  if (error) return fail(error);
  refreshAll();
  return { ok: true };
}

export async function deleteSurvey(surveyId: string): Promise<ActionResult> {
  if (!id.safeParse(surveyId).success) return FAILED;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("surveys").delete().eq("id", surveyId);
  if (error) return fail(error);
  refreshAll();
  return { ok: true };
}

export async function deleteResponse(responseId: string): Promise<ActionResult> {
  if (!id.safeParse(responseId).success) return FAILED;
  const { supabase } = await requireUser();
  const { error } = await supabase.from("responses").delete().eq("id", responseId);
  if (error) return fail(error);
  refreshAll();
  return { ok: true };
}

export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, userId } = await requireUser();
  const { error } = await supabase.from("profiles").update({ full_name: parsed.data.fullName }).eq("id", userId);
  if (error) return fail(error);
  refreshAll();
  return { ok: true };
}
