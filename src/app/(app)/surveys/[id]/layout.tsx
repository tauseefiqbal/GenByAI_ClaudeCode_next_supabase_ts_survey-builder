import type { Metadata } from "next";
import { NavTabs } from "@/components/app/nav";
import { StatusBadge } from "@/components/app/survey-list";
import { getOverview } from "@/lib/surveys/data";

export async function generateMetadata({ params }: LayoutProps<"/surveys/[id]">): Promise<Metadata> {
  const survey = await getOverview((await params).id);
  return { title: survey.title || "Untitled survey" };
}

export default async function SurveyLayout({ children, params }: LayoutProps<"/surveys/[id]">) {
  const survey = await getOverview((await params).id);
  const base = `/surveys/${survey.id}`;
  return (
    <>
      <div className="border-b bg-card">
        <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
          <div className="flex items-center gap-3">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{survey.title || "Untitled survey"}</h1>
            <StatusBadge status={survey.status} />
          </div>
          <div className="mt-2">
            <NavTabs label="Survey" items={[
              { href: `${base}/edit`, label: "Edit" }, { href: `${base}/preview`, label: "Preview" }, { href: `${base}/share`, label: "Share" },
              { href: `${base}/responses`, label: `Responses (${survey.response_count.toLocaleString("en")})` }, { href: `${base}/analytics`, label: "Analytics" },
            ]} />
          </div>
        </div>
      </div>
      {children}
    </>
  );
}
