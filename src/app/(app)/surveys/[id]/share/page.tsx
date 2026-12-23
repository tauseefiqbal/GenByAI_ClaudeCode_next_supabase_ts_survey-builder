import { SharePanel } from "@/components/app/share-panel";
import { surveyUrl } from "@/lib/env";
import { getSurvey } from "@/lib/surveys/data";
import { getPublishIssues } from "@/lib/surveys/schema";

export default async function SharePage({ params }: PageProps<"/surveys/[id]/share">) {
  const survey = await getSurvey((await params).id);
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <SharePanel id={survey.id} title={survey.title} url={surveyUrl(survey.slug)} live={survey.status === "published"}
        issues={getPublishIssues(survey).map((issue) => issue.message)} />
    </main>
  );
}
