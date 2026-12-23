import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return (
    <ProsePage title="Privacy policy" intro="What Survey Builder stores, why, and what you can do about it.">
      <section>
        <h2>If you have an account</h2>
        <p>We store your name, email address and a protected form of your password so you can sign in, along with the surveys you create. We use your email only for account messages, such as confirming your address or resetting your password.</p>
      </section>
      <section>
        <h2>If you answer a survey</h2>
        <p>We store the answers you submit, the time you submitted them and how long the survey took. We don&apos;t attach your name, email or IP address to a response unless a question asks for it and you choose to answer.</p>
        <p>The person who created the survey can read, export and delete your answers. They decide how to use them, so contact them with questions about a particular survey.</p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>We use cookies only to keep account holders signed in. Answering a survey doesn&apos;t set any. We don&apos;t use advertising or tracking cookies.</p>
      </section>
      <section>
        <h2>Where data is kept</h2>
        <p>Accounts, surveys and responses are stored with Supabase, our database and sign-in provider. Access rules in the database keep each account&apos;s data separate. We don&apos;t sell your data.</p>
      </section>
      <section>
        <h2>Deleting data</h2>
        <p>You can delete a response or a whole survey at any time. Deleting a survey also deletes its responses. This can&apos;t be undone.</p>
      </section>
    </ProsePage>
  );
}
