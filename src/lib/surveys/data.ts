import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { ResponseRow } from "./csv";
import { surveyContentSchema, type SurveyContent, type SurveyStatus } from "./schema";

export type SurveyOverview = {
  id: string; title: string; status: SurveyStatus; slug: string;
  updated_at: string; question_count: number; response_count: number;
};
export type Survey = SurveyContent & { id: string; status: SurveyStatus; slug: string; version: number };
export type Activity = { date: string; count: number }[];
export type QuestionStats = {
  answered: number; counts: Record<string, number> | null;
  average: number | null; min: number | null; max: number | null; recent: string[] | null;
};
export type Analytics = {
  total: number; last_7_days: number; median_seconds: number | null; last_response_at: string | null;
  activity: Activity; questions: Record<string, QuestionStats>;
};
export type DashboardStats = { total: number; published: number; draft: number; responses: number; activity: Activity };

const OVERVIEW = "id,title,status,slug,updated_at,question_count,response_count";

/** Throws so the nearest error boundary offers a retry. */
function check(error: { message: string } | null) {
  if (error) throw new Error(`Database request failed: ${error.message}`);
}

export async function getDashboard() {
  const { supabase } = await requireUser();
  const [stats, recent] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    supabase.from("survey_overview").select(OVERVIEW).order("updated_at", { ascending: false }).limit(5),
  ]);
  check(stats.error);
  check(recent.error);
  return { stats: stats.data as DashboardStats, recent: recent.data as SurveyOverview[] };
}

export const SURVEYS_PER_PAGE = 20;
export async function listSurveys({ search, status, page }: { search: string; status?: SurveyStatus; page: number }) {
  const { supabase } = await requireUser();
  let query = supabase.from("survey_overview").select(OVERVIEW, { count: "exact" });
  if (search) query = query.ilike("title", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  if (status) query = query.eq("status", status);
  const from = (page - 1) * SURVEYS_PER_PAGE;
  const { data, count, error } = await query
    .order("updated_at", { ascending: false }).order("id").range(from, from + SURVEYS_PER_PAGE - 1);
  // PGRST103: the page is past the end, for example after deleting its last survey.
  if (error?.code === "PGRST103") return { surveys: [], total: 0 };
  check(error);
  return { surveys: data as SurveyOverview[], total: count ?? 0 };
}

export const getOverview = cache(async (id: string): Promise<SurveyOverview> => {
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireUser();
  const { data, error } = await supabase.from("survey_overview").select(OVERVIEW).eq("id", id).maybeSingle();
  check(error);
  if (!data) notFound();
  return data as SurveyOverview;
});

export const getSurvey = cache(async (id: string): Promise<Survey> => {
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireUser();
  const [survey, questions] = await Promise.all([
    supabase.from("surveys").select("id,title,description,status,slug,theme,settings,version").eq("id", id).maybeSingle(),
    supabase.from("questions").select("id,type,title,description,required,config").eq("survey_id", id).order("position"),
  ]);
  check(survey.error);
  check(questions.error);
  if (!survey.data) notFound();
  const { status, slug, version } = survey.data;
  return { ...surveyContentSchema.parse({ ...survey.data, questions: questions.data }), id, status, slug, version };
});

export async function getAnalytics(id: string): Promise<Analytics> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("survey_analytics", { p_survey_id: id });
  check(error);
  return data as Analytics;
}

/**
 * Reads one survey's responses in slices. Sign-in is resolved once, up front, because
 * cookies can't be read any more when the CSV export is already streaming.
 */
export async function responseReader(id: string, { oldestFirst = false } = {}) {
  const { supabase } = await requireUser();
  return async (from: number, size: number) => {
    const { data, count, error } = await supabase.from("response_details")
      .select("id,submitted_at,duration_seconds,answers", { count: "exact" }).eq("survey_id", id)
      .order("submitted_at", { ascending: oldestFirst }).order("id").range(from, from + size - 1);
    if (error?.code === "PGRST103") return { rows: [], total: 0 };
    check(error);
    return { rows: data as ResponseRow[], total: count ?? 0 };
  };
}
