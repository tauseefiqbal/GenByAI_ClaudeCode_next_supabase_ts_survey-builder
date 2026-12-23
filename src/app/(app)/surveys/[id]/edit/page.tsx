import { SurveyEditor } from "@/components/editor/survey-editor";
import { getOverview, getSurvey } from "@/lib/surveys/data";

export default async function EditSurveyPage({ params }: PageProps<"/surveys/[id]/edit">) {
  const { id } = await params;
  const [survey, overview] = await Promise.all([getSurvey(id), getOverview(id)]);
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
      <SurveyEditor key={survey.id} survey={survey} responseCount={overview.response_count} />
    </main>
  );
}
