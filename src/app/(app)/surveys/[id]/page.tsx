import { redirect } from "next/navigation";

export default async function SurveyPage({ params }: PageProps<"/surveys/[id]">) {
  redirect(`/surveys/${encodeURIComponent((await params).id)}/edit`);
}
