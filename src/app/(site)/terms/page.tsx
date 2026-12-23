import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose";

export const metadata: Metadata = { title: "Terms and conditions" };

export default function TermsPage() {
  return (
    <ProsePage title="Terms and conditions" intro="By creating an account you agree to these terms.">
      <section>
        <h2>The service</h2>
        <p>Survey Builder is free to use. Every registered user can create, publish and analyze surveys at no charge.</p>
      </section>
      <section>
        <h2>Your account</h2>
        <p>Use a real email address, keep your password private, and only use an account that belongs to you. You are responsible for what happens under your account.</p>
      </section>
      <section>
        <h2>Your content</h2>
        <p>You own the surveys you write and the responses you collect. You are responsible for having the right to ask for the information in your surveys, and for handling it lawfully.</p>
      </section>
      <section>
        <h2>What isn&apos;t allowed</h2>
        <ul>
          <li>Asking for passwords, payment card numbers or other login details</li>
          <li>Pretending to be another person or organization</li>
          <li>Sending survey links as spam</li>
          <li>Content that is illegal, or that threatens or harasses people</li>
          <li>Trying to reach other people&apos;s data or disrupt the service</li>
        </ul>
        <p>Surveys or accounts that break these rules may be removed.</p>
      </section>
      <section>
        <h2>Availability</h2>
        <p>The service is provided as it is, without a guarantee that it will always be available. Export responses you can&apos;t afford to lose.</p>
      </section>
    </ProsePage>
  );
}
