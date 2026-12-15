import Link from "next/link";
import { LegalPage } from "@/components/ui/LegalPage";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

// Text-message (A2P 10DLC) registration reviews this page: carriers require the
// "Text messages" section, and in particular the sentence that opt-in data and
// consent are never shared. Keep that wording intact when editing.

export const metadata = pageMetadata({
  title: "Privacy Policy",
  description: `How ${site.name} collects, uses and protects your information, including text message opt-in data.`,
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={`What ${site.name} collects when you visit our website, request a quote, call, text or email us, and how we use it.`}
      effective="December 14, 2026"
    >
      <p>
        {site.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is a pressure washing and exterior cleaning
        company serving {site.region}. This policy applies to bluestoneprowash.com and to the calls,
        texts and emails you exchange with us.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Details you give us:</strong>{" "}your name, phone number, email address, property address
          or city, the service you&apos;re interested in, anything you send us through our website chat or forms, and your
          text message choices.
        </li>
        <li>
          <strong>Conversations:</strong> when you call, text or email us, we keep the messages so we can
          follow up on your quote and your job.
        </li>
        <li>
          <strong>Website usage:</strong> we use Google Analytics, which sets cookies to show us how the
          site is used (pages viewed, approximate location, device and browser). It does not tell us who
          you are.
        </li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To prepare and send your quote, schedule and carry out the work, and follow up afterward.</li>
        <li>
          To contact you by phone or email, and by text message if you agreed to receive texts (see below).
        </li>
        <li>To keep business records, and to protect our website and inbox from spam and fraud.</li>
        <li>To improve our website and our service.</li>
      </ul>

      <h2 id="sms">Text messages</h2>
      <p>
        We only text people who have agreed to receive text messages from us, for example by ticking
        the text message consent box when they contact us through our website. Agreeing is optional
        and is never required to get a quote or hire us.
      </p>
      <p>
        Message frequency varies. Message and data rates may apply. Reply <strong>STOP</strong> to any
        message to opt out, or <strong>HELP</strong> for help. See our{" "}
        <Link href="/terms#sms">text message terms</Link> for the full details.
      </p>
      <p>
        <strong>
          No mobile information will be shared with third parties or affiliates for marketing or
          promotional purposes. Information sharing to subcontractors in support services, such as
          customer service, is permitted. All other use case categories exclude text messaging
          originator opt-in data and consent; this information will not be shared with any third
          parties.
        </strong>
      </p>

      <h2>How we share it</h2>
      <p>
        <strong>We do not sell your personal information.</strong> We share it only with service
        providers that help us run the business (website hosting, form delivery and email, customer
        management and scheduling, website chat, text messaging, and website analytics), and only so they can provide
        that service to us. We may also disclose information when the law requires it. Text messaging
        opt-in data and consent are never shared, as described above.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your information for as long as we need it to serve you and to keep ordinary business
        records. You can ask us to delete it at any time.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>Stop text messages at any time by replying STOP.</li>
        <li>
          Ask to see, correct or delete your information by emailing{" "}
          <a href={`mailto:${site.email}`}>{site.email}</a> or calling{" "}
          <a href={site.phoneHref}>{site.phoneDisplay}</a>.
        </li>
        <li>
          Block or delete cookies in your browser settings, or install Google&apos;s{" "}
          <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
            Analytics opt-out add-on
          </a>
          .
        </li>
      </ul>

      <h2>Children</h2>
      <p>
        Our services are for adults. We don&apos;t knowingly collect information from children under 13.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        If we change this policy, we&apos;ll update this page and the effective date at the top.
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
