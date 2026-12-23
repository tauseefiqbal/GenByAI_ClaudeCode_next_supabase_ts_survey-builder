import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/site/prose";

export const metadata: Metadata = { title: "About", description: "Survey Builder is a free online tool for creating surveys and understanding the answers." };

export default function AboutPage() {
  return (
    <ProsePage title="About Survey Builder" intro="Asking people what they think should be simple, and it shouldn't cost anything.">
      <section>
        <h2>What it is</h2>
        <p>Survey Builder is a free website for creating surveys, sharing them and understanding the answers. It suits teachers, community groups, event organizers, researchers, teams and anyone else with something to ask.</p>
      </section>
      <section>
        <h2>What you need</h2>
        <p>An account, so your surveys and responses are kept safely and only you can manage them. The people who answer your surveys don&apos;t need one.</p>
      </section>
      <section>
        <h2>What it costs</h2>
        <p>Nothing. Every registered user has every feature. <Link href="/signup">Create an account</Link> to start.</p>
      </section>
    </ProsePage>
  );
}
