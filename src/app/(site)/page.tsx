import Link from "next/link";
import { BarChart3, FileDown, GripVertical, Link2, Palette, ShieldCheck } from "lucide-react";
import { Playground } from "@/components/site/playground";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { QUESTION_META } from "@/lib/surveys/questions";
import { QUESTION_TYPES } from "@/lib/surveys/schema";

const FEATURES = [
  { icon: GripVertical, title: "Drag questions into order", text: "Write, duplicate and rearrange questions on one page. Drafts save as you type." },
  { icon: Palette, title: "Make it look like yours", text: "Choose the accent color, background and typeface, and write your own thank-you message." },
  { icon: Link2, title: "Share one link", text: "Publish and send the link anywhere. It opens on any phone or computer, no account needed." },
  { icon: BarChart3, title: "See the results as they arrive", text: "Every question gets a summary: counts, averages, and the latest written answers." },
  { icon: FileDown, title: "Export every response", text: "Download a CSV file that opens in Excel, Google Sheets or any analysis tool." },
  { icon: ShieldCheck, title: "Your surveys stay yours", text: "Only you can edit your surveys and read the responses. The database enforces it." },
];

const STEPS = [
  { title: "Create an account", text: "Sign up with your name and email. That is the only requirement." },
  { title: "Build your survey", text: "Start from a blank page or a template, add your questions and preview the result." },
  { title: "Publish and share", text: "Turn the survey on and send its link by email, chat or social media." },
  { title: "Read the results", text: "Follow responses as they come in, explore the charts and export the data." },
];

const BENEFITS = [
  { title: "Free for everyone", text: "Every account has every feature. There is nothing to buy." },
  { title: "As many surveys as you need", text: "Create one or one hundred. There is no cap on surveys or responses." },
  { title: "Easy on respondents", text: "People open the link and answer. No sign-up, no app." },
  { title: "Made for keyboards and screen readers", text: "Questions are labelled properly and can be answered without a mouse." },
];

const FAQ = [
  { q: "Is Survey Builder really free?", a: "Yes. Creating, publishing, sharing, collecting responses and viewing analytics are free for every registered user. You never need to enter card details." },
  { q: "Do people need an account to answer my survey?", a: "No. Anyone with the link to a published survey can answer it. Only survey creators need an account." },
  { q: "Is there a limit on surveys or responses?", a: "No. You can create as many surveys as you like, and each one can collect as many responses as people send." },
  { q: "Who can see my surveys and responses?", a: "Only you can see drafts and responses. A published survey can be answered by anyone who has its link." },
  { q: "Can I edit a survey after publishing it?", a: "Yes. Changes go live when you save them. You can also unpublish a survey at any time to stop collecting responses, and the ones you have are kept." },
  { q: "Can I get my data out?", a: "Yes. Export all responses to a survey as a CSV file whenever you want." },
];

const section = "mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24";
const h2 = "max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl";

export default function HomePage() {
  return (
    <>
      <section className="bg-muted">
        <div className="mx-auto max-w-6xl px-5 pt-14 pb-12 sm:px-8 sm:pt-20">
          <h1 className="max-w-4xl text-5xl leading-[1.02] font-semibold tracking-tight sm:text-7xl">
            Create Professional Surveys <span className="marker marker-draw">in Minutes.</span>
          </h1>
          <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <p className="max-w-xl text-lg text-pretty text-muted-foreground">
              Build beautiful surveys, share them with anyone, collect responses, and analyze results, all completely free. Simply create an account and start building.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/signup">Create Your Free Survey</Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="#features">Explore Features</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="preview-title" className="bg-[linear-gradient(to_bottom,var(--muted)_50%,transparent_50%)]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <h2 id="preview-title" className="mb-4 text-lg font-medium">Try the builder: pick a question type and edit it</h2>
          <Playground />
        </div>
      </section>

      <section id="features" className={section}>
        <h2 className={h2}>Everything from first question to final result</h2>
        <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon className="size-6 text-primary" aria-hidden="true" />
              <h3 className="mt-4 text-lg font-medium">{title}</h3>
              <p className="mt-1.5 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="question-types" className="bg-foreground text-background">
        <div className={section}>
          <h2 className={h2}>Eleven ways to ask</h2>
          <dl className="mt-10 grid sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-3">
            {QUESTION_TYPES.map((type) => {
              const { icon: Icon, label, hint } = QUESTION_META[type];
              return (
                <div key={type} className="flex gap-4 border-t border-background/20 py-4">
                  <Icon className="mt-0.5 size-5 shrink-0 text-highlight" aria-hidden="true" />
                  <div><dt className="font-medium">{label}</dt><dd className="text-sm text-background/75">{hint}</dd></div>
                </div>
              );
            })}
          </dl>
        </div>
      </section>

      <section id="how-it-works" className={section}>
        <h2 className={h2}>How it works</h2>
        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ title, text }, index) => (
            <li key={title} className="border-t-2 border-primary pt-4">
              <span className="font-heading text-3xl font-semibold text-primary" aria-hidden="true">{index + 1}</span>
              <h3 className="mt-3 text-lg font-medium">{title}</h3>
              <p className="mt-1.5 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="benefits" className="bg-secondary">
        <div className={`${section} grid gap-10 lg:grid-cols-[2fr_3fr]`}>
          <h2 className={h2}>Simple for you, and for the people you ask</h2>
          <dl className="grid gap-8 sm:grid-cols-2">
            {BENEFITS.map(({ title, text }) => (
              <div key={title}><dt className="font-heading text-lg font-medium">{title}</dt><dd className="mt-1.5 text-muted-foreground">{text}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section id="faq" className={`${section} grid gap-8 lg:grid-cols-[2fr_3fr]`}>
        <h2 className={h2}>Questions about Survey Builder</h2>
        <Accordion type="single" collapsible>
          {FAQ.map(({ q, a }) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="py-4 text-base">{q}</AccordionTrigger>
              <AccordionContent className="pb-5 text-base text-muted-foreground">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-col gap-7 px-5 py-16 sm:px-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">What would you like to ask?</h2>
            <p className="mt-2 text-lg text-primary-foreground/85">Create an account and build your first survey for free.</p>
          </div>
          <Button asChild size="lg" className="self-start bg-highlight text-foreground hover:bg-highlight/85 md:self-auto"><Link href="/signup">Create Your Free Survey</Link></Button>
        </div>
      </section>
    </>
  );
}
