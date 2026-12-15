import Link from "next/link";
import { LegalPage } from "@/components/ui/LegalPage";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

// The "Text messages" section is what carriers review for text-message (A2P
// 10DLC) registration: program description, how to opt in, frequency, rates,
// STOP/HELP, carrier liability, and a link to the privacy policy. Keep its
// message types in step with the consent wording in the website chat widget
// and, when it's on, the quote form's checkboxes (QuoteForm.tsx).

export const metadata = pageMetadata({
  title: "Terms & Conditions",
  description: `Terms for using the ${site.name} website and for our text messages: how to opt in, message frequency, rates, and how to opt out.`,
  path: "/terms",
});

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      intro={`The terms for using our website and for receiving text messages from ${site.name}.`}
      effective="December 14, 2026"
    >
      <h2 id="sms">Text messages</h2>
      <p>
        {site.name} sends text messages to customers and to people who request a quote, only with
        their consent. There are two kinds:
      </p>
      <ul>
        <li>
          <strong>Quote and appointment messages:</strong> replies about your quote, scheduling,
          appointment reminders, arrival notices and updates about your service.
        </li>
        <li>
          <strong>Marketing messages:</strong> occasional seasonal reminders and special offers.
        </li>
      </ul>

      <h3>How to opt in</h3>
      <p>
        Tick the text message consent box when you contact us through our website, for example in
        the chat on our <Link href="/contact">contact page</Link>. The box is never ticked for you and
        it is optional: consent to receive text messages is not a condition of any purchase, and you
        can get a quote without it.
      </p>

      <h3>Frequency and cost</h3>
      <p>
        Message frequency varies. Quote and appointment messages depend on your job; marketing messages
        are occasional. Message and data rates may apply, depending on your mobile plan.
      </p>

      <h3>How to opt out</h3>
      <p>
        Reply <strong>STOP</strong>{" "}to any message at any time (CANCEL, END, QUIT and UNSUBSCRIBE also
        work). You&apos;ll get one message confirming you&apos;re unsubscribed, and no more texts after
        that. To start again, reply <strong>START</strong>.
      </p>

      <h3>Help</h3>
      <p>
        Reply <strong>HELP</strong> to any message, call <a href={site.phoneHref}>{site.phoneDisplay}</a>,
        or email <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>

      <h3>Other details</h3>
      <ul>
        <li>Mobile carriers are not liable for delayed or undelivered messages.</li>
        <li>
          Your mobile number and text message consent are never shared with third parties for their
          marketing. See our <Link href="/privacy">Privacy Policy</Link>.
        </li>
      </ul>

      <h2>Quotes and services</h2>
      <p>
        Quotes are free and carry no obligation. The details of any job, including price and timing, are
        agreed directly between you and {site.name}.
      </p>

      <h2>Using this website</h2>
      <p>
        The text, photos and logos on this website belong to {site.name} and may not be copied without
        permission. We work to keep the information here accurate, but it is provided as is. Prices,
        services and availability are confirmed when we quote your job.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        If we change these terms, we&apos;ll update this page and the effective date at the top.
      </p>

      <h2>Contact us</h2>
      <p>
        {site.name}, {site.region}
        <br />
        Phone: <a href={site.phoneHref}>{site.phoneDisplay}</a>
        <br />
        Email: <a href={`mailto:${site.email}`}>{site.email}</a>
      </p>
    </LegalPage>
  );
}
