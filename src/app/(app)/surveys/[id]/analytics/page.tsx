import Link from "next/link";
import { ActivityChart } from "@/components/app/activity-chart";
import { LocalTime } from "@/components/app/local-time";
import { EmptyState, Stats } from "@/components/app/page";
import { QuestionResults } from "@/components/app/question-results";
import { Button } from "@/components/ui/button";
import { getAnalytics, getSurvey } from "@/lib/surveys/data";
import { formatDuration } from "@/lib/surveys/questions";

export default async function AnalyticsPage({ params }: PageProps<"/surveys/[id]/analytics">) {
  const { id } = await params;
  const [survey, analytics] = await Promise.all([getSurvey(id), getAnalytics(id)]);
  const live = survey.status === "published";
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 content-start gap-6 px-4 py-8 sm:px-6">
      {analytics.total === 0 ? (
        <EmptyState title="No results yet" text={live ? "Share your survey link. Results appear here with the first response." : "Publish your survey to start collecting responses."}>
          <Button asChild><Link href={`/surveys/${id}/share`}>{live ? "Share survey" : "Publish survey"}</Link></Button>
        </EmptyState>
      ) : (
        <>
          <Stats items={[
            { label: "Responses", value: analytics.total.toLocaleString("en") },
            { label: "Last 7 days", value: analytics.last_7_days.toLocaleString("en") },
            { label: "Typical time to finish", value: analytics.median_seconds === null ? "Unknown" : formatDuration(analytics.median_seconds) },
            { label: "Latest response", value: analytics.last_response_at ? <LocalTime value={analytics.last_response_at} /> : "None" },
          ]} />
          <section className="rounded-xl border bg-card p-5 sm:p-6">
            <h2 className="mb-4 text-xl font-semibold">Responses per day, last 30 days (UTC)</h2>
            <ActivityChart data={analytics.activity} />
          </section>
          <h2 className="mt-2 text-xl font-semibold">Results by question</h2>
          {survey.questions.map((question, index) => analytics.questions[question.id] && (
            <QuestionResults key={question.id} question={question} index={index + 1} stats={analytics.questions[question.id]} />
          ))}
        </>
      )}
    </main>
  );
}
