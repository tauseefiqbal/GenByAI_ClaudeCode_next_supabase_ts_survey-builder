import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateSurvey } from "@/components/app/create-survey";
import { EmptyState, PageHeading, Pagination, pageNumber } from "@/components/app/page";
import { SurveyList } from "@/components/app/survey-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listSurveys, SURVEYS_PER_PAGE } from "@/lib/surveys/data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Surveys" };

const FILTERS = [{ value: undefined, label: "All" }, { value: "published", label: "Published" }, { value: "draft", label: "Drafts" }] as const;

export default async function SurveysPage({ searchParams }: PageProps<"/surveys">) {
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = params.status === "published" || params.status === "draft" ? params.status : undefined;
  const page = pageNumber(params.page);
  const { surveys, total } = await listSurveys({ search, status, page });

  const href = (next: { status?: string; page?: number }) => {
    const query = new URLSearchParams();
    if (search) query.set("q", search);
    if (next.status) query.set("status", next.status);
    if (next.page && next.page > 1) query.set("page", String(next.page));
    return query.size ? `/surveys?${query}` : "/surveys";
  };
  if (!surveys.length && page > 1) redirect(href({ status }));

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      <PageHeading title="Surveys"><CreateSurvey /></PageHeading>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter by status" className="flex gap-1">
          {FILTERS.map(({ value, label }) => (
            <Link key={label} href={href({ status: value })} aria-current={value === status ? "true" : undefined}
              className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", value === status ? "bg-foreground text-background" : "text-muted-foreground hover:bg-border/60")}>{label}</Link>
          ))}
        </nav>
        <form className="flex w-full gap-2 sm:w-80" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <Input key={search} type="search" name="q" defaultValue={search} placeholder="Search by title" aria-label="Search surveys by title" className="h-9 bg-card" />
          <Button variant="outline">Search</Button>
        </form>
      </div>
      {surveys.length ? <SurveyList surveys={surveys} /> : search || status ? (
        <EmptyState title="No surveys match" text="Try a different title or filter."><Button asChild variant="outline"><Link href="/surveys">Show all surveys</Link></Button></EmptyState>
      ) : (
        <EmptyState title="No surveys yet" text="Create one from scratch or start with a template."><CreateSurvey label="Create a survey" /></EmptyState>
      )}
      <Pagination page={page} pages={Math.ceil(total / SURVEYS_PER_PAGE)} href={(next) => href({ status, page: next })} />
    </main>
  );
}
