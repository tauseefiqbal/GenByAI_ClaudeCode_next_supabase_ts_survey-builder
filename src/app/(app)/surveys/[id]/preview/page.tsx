import { SurveyForm } from "@/components/survey/survey-form";
import { getSurvey } from "@/lib/surveys/data";

export default async function PreviewPage({ params }: PageProps<"/surveys/[id]/preview">) {
  const survey = await getSurvey((await params).id);
  return (
    <>
      <p className="border-b bg-secondary px-4 py-2.5 text-center text-sm">This is what respondents see. Answers you enter here aren&apos;t saved.</p>
      <SurveyForm survey={survey} preview />
    </>
  );
}
