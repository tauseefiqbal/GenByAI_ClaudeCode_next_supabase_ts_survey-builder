import Link from "next/link";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { EmptyState, Pagination, pageNumber } from "@/components/app/page";
import { ResponsesTable } from "@/components/app/responses-table";
import { Button } from "@/components/ui/button";
import { responseReader, getSurvey } from "@/lib/surveys/data";

const PER_PAGE = 25;

export default async function ResponsesPage({ params, searchParams }: PageProps<"/surveys/[id]/responses">) {
  const survey = await getSurvey((await params).id);
  const page = pageNumber((await searchParams).page);
  const { rows, total } = await (await responseReader(survey.id))((page - 1) * PER_PAGE, PER_PAGE);
  const base = `/surveys/${survey.id}`;
  if (!rows.length && page > 1) redirect(`${base}/responses`);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
      {total === 0 ? (
        <EmptyState title="No responses yet" text={survey.status === "published" ? "Share your survey link and responses will appear here." : "Publish your survey to start collecting responses."}>
          <Button asChild><Link href={`${base}/share`}>{survey.status === "published" ? "Share survey" : "Publish survey"}</Link></Button>
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{total.toLocaleString("en")} {total === 1 ? "response" : "responses"}</h2>
            <Button asChild variant="outline"><a href={`${base}/export`} download><Download />Export CSV</a></Button>
          </div>
          <ResponsesTable rows={rows} questions={survey.questions} />
          <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} href={(next) => `${base}/responses?page=${next}`} />
        </>
      )}
    </main>
  );
}
