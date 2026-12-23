import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Features",
  description: "Survey building, sharing, response collection, CSV export and analytics. All free for every registered user.",
};

const GROUPS = [
  { title: "Build", items: [
    "Eleven question types, from short text to star ratings and number scales",
    "Drag-and-drop ordering that also works from the keyboard",
    "Required questions, help text, placeholders and number limits",
    "Templates for customer feedback, events and team check-ins",
    "Drafts that save as you type",
  ] },
  { title: "Customize", items: [
    "Any accent color, with text that stays readable on top of it",
    "Three backgrounds and three typefaces",
    "Your own submit button and thank-you message",
    "Optional progress bar and question numbers",
  ] },
  { title: "Share", items: [
    "A private link for every published survey",
    "No account needed to answer",
    "Unpublish at any time and keep the responses you have",
    "Duplicate a survey to run it again",
  ] },
  { title: "Understand", items: [
    "Response totals, daily activity and typical completion time",
    "Counts and percentages for every choice question",
    "Averages for ratings, scales and numbers",
    "Browse or delete individual responses",
    "CSV export of every response",
  ] },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-20">
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">Every feature, for every account</h1>
      <p className="mt-5 max-w-xl text-lg text-muted-foreground">Survey Builder is free. Create an account and all of this is yours to use.</p>
      <div className="mt-14 grid gap-12">
        {GROUPS.map(({ title, items }) => (
          <section key={title} className="grid gap-4 border-t pt-6 md:grid-cols-[1fr_2fr]">
            <h2 className="text-2xl font-semibold">{title}</h2>
            <ul className="grid gap-3 text-lg">{items.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        ))}
      </div>
      <Button asChild size="lg" className="mt-14"><Link href="/signup">Create Your Free Survey</Link></Button>
    </div>
  );
}
