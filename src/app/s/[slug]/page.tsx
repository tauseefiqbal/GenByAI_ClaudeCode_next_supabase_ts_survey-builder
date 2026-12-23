import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { SurveyForm } from "@/components/survey/survey-form";
import { createPublicClient } from "@/lib/supabase/server";
import { publicSurveySchema } from "@/lib/surveys/schema";

const loadSurvey = cache(async (slug: string) => {
  await connection();
  if (!/^[a-z0-9]{8,32}$/.test(slug)) return null;
  const { data, error } = await createPublicClient().rpc("get_public_survey", { p_slug: slug });
  if (error) throw new Error(`Loading the survey failed: ${error.message}`);
  return data ? publicSurveySchema.parse(data) : null;
});

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const survey = await loadSurvey((await params).slug);
  return {
    title: { absolute: survey?.title ?? "Survey not available" },
    description: survey?.description.slice(0, 200) || "Answer this survey. No account needed.",
    robots: { index: false },
  };
}

export default async function PublicSurveyPage({ params }: PageProps<"/s/[slug]">) {
  const survey = await loadSurvey((await params).slug);
  if (!survey) notFound();
  return <SurveyForm survey={survey} />;
}
