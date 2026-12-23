import type { Metadata } from "next";
import Link from "next/link";
import { ActivityChart } from "@/components/app/activity-chart";
import { CreateSurvey } from "@/components/app/create-survey";
import { EmptyState, PageHeading, Stats } from "@/components/app/page";
import { SurveyList } from "@/components/app/survey-list";
import { getDashboard } from "@/lib/surveys/data";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { stats, recent } = await getDashboard();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <PageHeading title="Dashboard"><CreateSurvey /></PageHeading>
      <Stats items={[
        { label: "Total surveys", value: stats.total.toLocaleString("en") },
        { label: "Published surveys", value: stats.published.toLocaleString("en") },
        { label: "Draft surveys", value: stats.draft.toLocaleString("en") },
        { label: "Total responses", value: stats.responses.toLocaleString("en") },
      ]} />
      <section className="mt-8">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-xl font-semibold">Recent surveys</h2>
          {stats.total > 0 && <Link href="/surveys" className="text-sm font-medium text-primary underline-offset-4 hover:underline">All surveys</Link>}
        </div>
        {recent.length ? <SurveyList surveys={recent} /> : (
          <EmptyState title="Create your first survey" text="Start from a blank page or pick a template. You can share it as soon as you publish."><CreateSurvey label="Create a survey" /></EmptyState>
        )}
      </section>
      <section className="mt-8 rounded-xl border bg-card p-5">
        <h2 className="text-xl font-semibold">Survey activity</h2>
        <p className="mb-4 text-sm text-muted-foreground">Responses per day across all your surveys, last 30 days (UTC)</p>
        <ActivityChart data={stats.activity} />
      </section>
    </main>
  );
}
