import { QUESTION_META, scaleValues } from "@/lib/surveys/questions";
import type { QuestionStats } from "@/lib/surveys/data";
import type { Question } from "@/lib/surveys/schema";

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

function choices(question: Question, counts: Record<string, number>): { key: string; label: string; count: number }[] {
  if (question.type === "yes_no") return [["true", "Yes"], ["false", "No"]].map(([key, label]) => ({ key, label, count: counts[key] ?? 0 }));
  if (question.type === "rating" || question.type === "linear_scale") {
    return scaleValues(question).map((step) => ({
      key: String(step), label: question.type === "rating" ? `${step} ${step === 1 ? "star" : "stars"}` : String(step), count: counts[step] ?? 0,
    }));
  }
  const options = question.config.options ?? [];
  const known = options.map(({ id, label }) => ({ key: id, label, count: counts[id] ?? 0 }));
  const removed = Object.entries(counts).filter(([id]) => !options.some((option) => option.id === id)).reduce((sum, [, count]) => sum + count, 0);
  return removed ? [...known, { key: "removed", label: "(removed options)", count: removed }] : known;
}

/** Summary of one question: labelled bars for closed questions, latest answers for open ones. */
export function QuestionResults({ question, stats, index }: { question: Question; stats: QuestionStats; index: number }) {
  const { answered, counts, average, min, max, recent } = stats;
  return (
    <section className="rounded-xl border bg-card p-5 sm:p-6">
      <h3 className="text-lg font-medium wrap-anywhere">{index}. {question.title}</h3>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {QUESTION_META[question.type].label}, {answered.toLocaleString("en")} {answered === 1 ? "answer" : "answers"}
        {question.type === "multiple_choice" && answered > 0 && ". People could pick several, so percentages can add up to more than 100%"}
      </p>
      {answered > 0 && average !== null && (
        <dl className="mt-4 flex gap-8">
          {[["Average", average], ["Lowest", min], ["Highest", max]].map(([label, value]) => value !== null && (
            <div key={label} className="flex flex-col-reverse"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-heading text-2xl font-semibold">{number.format(Number(value))}</dd></div>
          ))}
        </dl>
      )}
      {answered > 0 && counts && (
        <table className="mt-4 w-full table-fixed border-separate border-spacing-y-2 text-sm">
          <caption className="sr-only">Answers to {question.title}</caption>
          <colgroup><col className="w-24 sm:w-48" /><col /><col className="w-24" /></colgroup>
          <thead className="sr-only"><tr><th>Answer</th><th>Share</th><th>Count and percentage</th></tr></thead>
          <tbody>
            {choices(question, counts).map(({ key, label, count }) => {
              const share = (count / answered) * 100;
              return (
                <tr key={key}>
                  <th scope="row" className="w-px max-w-32 min-w-14 pr-4 text-left font-normal wrap-anywhere sm:max-w-64">{label}</th>
                  <td aria-hidden="true"><div className="h-4 rounded-r bg-muted"><div className="h-full rounded-r bg-chart-1" style={{ width: `${share}%` }} /></div></td>
                  <td className="pl-4 text-right whitespace-nowrap tabular-nums">{count.toLocaleString("en")} <span className="text-muted-foreground">({Math.round(share)}%)</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {recent && recent.length > 0 && (
        <>
          <h4 className="mt-5 text-sm font-medium">Latest answers</h4>
          <ul className="mt-2 divide-y border-y">
            {recent.map((answer, position) => <li key={position} className="line-clamp-4 py-2.5 whitespace-pre-line wrap-anywhere">{answer}</li>)}
          </ul>
        </>
      )}
      {answered === 0 && <p className="mt-4 text-muted-foreground">Nobody has answered this question yet.</p>}
    </section>
  );
}
