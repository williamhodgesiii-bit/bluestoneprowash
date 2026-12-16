"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Container } from "../ui/Container";
import { Icon, type IconName } from "../ui/Icon";
import { Button } from "../ui/Button";
import { quoteFormEnabled, services, site } from "@/lib/site";
import { HONEYPOT_FIELD, spamReason, type SpamReason } from "@/lib/spam";
import { chatReady, openChat, subscribeChatReady } from "@/lib/chat";

const contactMethods: { icon: IconName; label: string; value: string; href?: string }[] = [
  { icon: "Phone", label: "Call us", value: site.phoneDisplay, href: site.phoneHref },
  { icon: "MessageSquare", label: "Text us", value: site.phoneDisplay, href: site.smsHref },
  { icon: "Mail", label: "Email", value: site.email, href: `mailto:${site.email}` },
  { icon: "Clock", label: "Hours", value: site.hours },
];

type Status = "idle" | "sending" | "sent" | "error";

// The form goes live on its own as soon as a Web3Forms key is configured (see
// `web3formsKey` in lib/site.ts). Until then we frost it over and point people
// at the phone number and info@ so a lead is never lost to a dead form — and so
// nothing can be submitted to an inbox that isn't the one shown on the site.
// Setting NEXT_PUBLIC_WEB3FORMS_KEY in Vercel and redeploying is all it takes.
const FORM_COMING_SOON: boolean = !site.web3formsKey;

export function QuoteForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [tooFast, setTooFast] = useState(false);
  // When the form appeared, for the "filled in faster than a person can" check.
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;

    // Spam screening (lib/spam.ts). A too-fast submit gets a polite "try again"
    // rather than a silent drop, so in the rare case it's a real person they can
    // just press the button again. Honeypot and sales-pitch spam is shown the
    // normal thank-you screen but goes nowhere, so the sender has no reason to
    // retry.
    const spam = spamReason(data, { elapsedMs: Date.now() - shownAt.current });
    setTooFast(spam === "too-fast");
    if (spam === "too-fast") {
      setStatus("error");
      return;
    }
    if (spam) {
      sendLeadToCrm(data, spam);
      setStatus("sent");
      form.reset();
      return;
    }

    setStatus("sending");
    sendLeadToCrm(data);

    try {
      if (site.web3formsKey) {
        const name = data.name?.trim();
        const service = data.service?.trim();

        // Web3Forms: free, unlimited form→email.
        //
        // Deliverability — the shape of this payload is load-bearing. Web3Forms
        // sends the lead from its own domain (noreply@web3forms.com), so a
        // payload that makes the mail *claim* to come from Bluestone Pro Wash
        // reads to Google Workspace as our own domain being spoofed by an
        // outside sender, and quote requests land in spam. To stay out of it:
        //   • from_name is the person who filled in the form, never the
        //     business — nothing pretends to be us.
        //   • replyto is that same person, so From and Reply-To agree instead
        //     of looking like forged brand mail pointing at a stranger.
        //   • the subject stays plain ASCII and reads like an ordinary enquiry
        //     (non-ASCII forces MIME encoded-word subjects, and "free quote"
        //     sales phrasing both count against the message).
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: site.web3formsKey,
            subject: `Quote request: ${name || "website visitor"}${service ? ` - ${service}` : ""}`,
            from_name: name || "Website visitor",
            // Reply-To → the customer, so hitting reply in the inbox answers them
            // directly instead of the website.
            replyto: data.email,
            // Clean, human-labeled lines so the email reads as a tidy lead
            // summary rather than raw form-field names.
            Name: name || "Not provided",
            Phone: data.phone,
            Email: data.email,
            Service: service || "Not specified",
            Address: data.address?.trim() || "Not provided",
            Details: data.message?.trim() || "None given",
            // The customer's text-message choices, kept with the lead as the
            // record of consent (or of no consent) for A2P compliance.
            "Texts about quote and appointments": consentLabel(data.sms_consent),
            "Marketing texts": consentLabel(data.sms_marketing),
            "Sent from": site.url,
            // Keep the spam honeypot (only present when a bot ticks the hidden box).
            botcheck: data.botcheck,
          }),
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message || "Submission failed");
      } else {
        // No key configured yet → open a prefilled email so a lead is never lost.
        const body = `Name: ${data.name}\nPhone: ${data.phone}\nEmail: ${data.email}\nService: ${data.service}\nAddress: ${data.address || "(not provided)"}\nTexts about quote and appointments: ${consentLabel(data.sms_consent)}\nMarketing texts: ${consentLabel(data.sms_marketing)}\n\n${data.message || ""}`;
        const mailto = `mailto:${site.email}?subject=${encodeURIComponent(`Quote request from ${data.name}`)}&body=${encodeURIComponent(body)}`;
        window.location.href = mailto;
      }
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return (
    <section id="quote" className="bg-steel-50 py-8 sm:py-14">
      <Container>
        {/* On phones the form itself comes first (flex-col-reverse) so nobody
            has to scroll past a full screen of blue panel to start typing;
            desktop keeps pitch left / form right. */}
        <div className="flex flex-col-reverse overflow-hidden rounded-2xl border border-steel-200 shadow-lift lg:grid lg:grid-cols-12">
          {/* Left: pitch + contact, in wrap blue */}
          <div className="bg-brand-600 p-6 text-white sm:p-10 lg:col-span-5">
            <span className="kicker text-brand-100">Free quote</span>
            <h2 className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-extrabold leading-[1.04] text-white">
              Tell us what needs cleaning.
            </h2>
            <p className="mt-3 max-w-md leading-relaxed text-white/85 sm:mt-4">
              We&apos;ll send a clear, upfront price, usually the same day. No deposit, no obligation,
              no hard sell.
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:gap-3">
              {contactMethods.map((m) => {
                const inner = (
                  <div className="flex items-center gap-3 rounded-lg bg-white/10 p-3.5 transition-colors hover:bg-white/15">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white text-brand-700">
                      <Icon name={m.icon} className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold uppercase tracking-wide text-white/60">{m.label}</div>
                      <div className="truncate font-bold text-white">{m.value}</div>
                    </div>
                  </div>
                );
                return m.href ? (
                  <a key={m.label} href={m.href}>
                    {inner}
                  </a>
                ) : (
                  <div key={m.label}>{inner}</div>
                );
              })}
            </div>
          </div>

          {/* Right: the form */}
          <div className="relative bg-white p-6 text-ink sm:p-10 lg:col-span-7">
            {!quoteFormEnabled ? (
              <MessageUsPanel />
            ) : status === "sent" ? (
              <div className="flex h-full min-h-[420px] flex-col items-center justify-center text-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-600">
                  <Icon name="BadgeCheck" className="h-8 w-8" />
                </span>
                <h3 className="mt-5 text-2xl font-extrabold text-ink">Thanks — we&apos;ve got it!</h3>
                <p className="mt-3 max-w-sm text-ink-soft">
                  We&apos;ll get back to you with a free quote, usually the same day. Need us sooner?
                  Call or text{" "}
                  <a href={site.phoneHref} className="font-semibold text-brand-700 hover:text-brand-600">
                    {site.phoneDisplay}
                  </a>{" "}
                  or email{" "}
                  <a
                    href={`mailto:${site.email}`}
                    className="font-semibold text-brand-700 hover:text-brand-600"
                  >
                    {site.email}
                  </a>
                  .
                </p>
              </div>
            ) : (
              <>
                {/* The real form, frosted + made inert while it's coming soon. */}
                <div
                  className={
                    FORM_COMING_SOON ? "pointer-events-none select-none opacity-50 blur-[3px]" : undefined
                  }
                  inert={FORM_COMING_SOON}
                >
                  <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {/* Spam honeypot — hidden from people, tempting to bots. */}
                <input
                  type="checkbox"
                  name="botcheck"
                  className="hidden"
                  style={{ display: "none" }}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />
                {/* Second honeypot: a text box parked off-screen (not display:none,
                    which smarter bots skip). The neutral name and the
                    password-manager ignore flags keep autofill from ever
                    touching it for a real visitor. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label htmlFor={HONEYPOT_FIELD}>Leave this field blank</label>
                  <input
                    id={HONEYPOT_FIELD}
                    name={HONEYPOT_FIELD}
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    data-1p-ignore
                    data-lpignore="true"
                    data-bwignore
                    data-form-type="other"
                  />
                </div>
                <h3 className="text-xl font-extrabold tracking-tight text-ink">Request your quote</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Full name" name="name" required placeholder="Jane Smith" />
                  <Field label="Phone" name="phone" type="tel" required placeholder="(205) 555-0199" />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Email" name="email" type="email" required placeholder="jane@email.com" />
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="service" className="text-sm font-semibold text-ink">
                      Service needed <span className="text-brand-600">*</span>
                    </label>
                    {/* Required: "Multiple / Not sure" covers anyone undecided,
                        and bots that only fill text boxes can't submit. */}
                    <select
                      id="service"
                      name="service"
                      required
                      defaultValue=""
                      className="rounded-lg border border-steel-300 bg-steel-50 px-4 py-3 text-ink outline-none transition-colors focus:border-brand-500 focus:bg-white"
                    >
                      <option value="" disabled>
                        Select a service…
                      </option>
                      {services.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name}
                        </option>
                      ))}
                      {services
                        .filter((s) => s.plans)
                        .map((s) => (
                          <option key={`${s.id}-plan`} value={`${s.name} Service Plan`}>
                            {s.name} Service Plan
                          </option>
                        ))}
                      <option value="Multiple / Not sure">Multiple / Not sure</option>
                    </select>
                  </div>
                </div>
                <Field label="Property address or city" name="address" placeholder="Hoover, AL" />
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="message" className="text-sm font-semibold text-ink">
                    Anything else? <span className="font-normal text-ink-soft">(optional)</span>
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={3}
                    placeholder="Tell us about the job: driveway size, roof type, etc."
                    className="resize-none rounded-lg border border-steel-300 bg-steel-50 px-4 py-3 text-ink outline-none transition-colors focus:border-brand-500 focus:bg-white"
                  />
                </div>

                {/* Text-message opt-in, as carriers require for A2P 10DLC
                    registration: never pre-ticked, never required to submit,
                    one box per message type, and the frequency / rates /
                    STOP / HELP disclosure plus policy links right beside
                    them. The wording mirrors the "Text messages" section of
                    /terms; change both together. */}
                <fieldset className="flex flex-col gap-3 rounded-lg border border-steel-200 bg-steel-50 p-4">
                  <legend className="sr-only">Text messages (optional)</legend>
                  <p aria-hidden="true" className="text-sm font-semibold text-ink">
                    Text messages <span className="font-normal text-ink-soft">(optional)</span>
                  </p>
                  <ConsentBox name="sms_consent">
                    <strong className="font-semibold text-ink">Text me about my quote and appointments.</strong>{" "}
                    I agree to receive text messages from {site.name} about my quote, scheduling,
                    appointment reminders and service updates at the phone number above.
                  </ConsentBox>
                  <ConsentBox name="sms_marketing">
                    <strong className="font-semibold text-ink">Send me occasional offers by text.</strong>{" "}
                    I agree to receive marketing text messages from {site.name}, such as seasonal
                    reminders and special offers, at the phone number above.
                  </ConsentBox>
                  <p className="text-xs leading-relaxed text-ink-soft">
                    Consent is not a condition of purchase. Message frequency varies. Message and data
                    rates may apply. Reply STOP to opt out or HELP for help. See our{" "}
                    <Link href="/privacy" className="font-semibold text-brand-700 underline hover:text-brand-600">
                      Privacy Policy
                    </Link>{" "}
                    and{" "}
                    <Link href="/terms#sms" className="font-semibold text-brand-700 underline hover:text-brand-600">
                      Terms
                    </Link>
                    .
                  </p>
                </fieldset>

                {status === "error" && (
                  <p className="text-sm font-medium text-red-600">
                    {tooFast
                      ? "That was quick! Please check your details and press the button again."
                      : `Something went wrong. Please call us at ${site.phoneDisplay}.`}
                  </p>
                )}

                <Button size="lg" className="mt-1 w-full" arrow disabled={status === "sending"}>
                  {status === "sending" ? "Sending…" : "Get my free quote"}
                </Button>
                <p className="text-center text-xs text-ink-soft">
                  We never sell or share your details. No spam, ever.
                </p>
                  </form>
                </div>

                {FORM_COMING_SOON && (
                  <div className="absolute inset-0 flex items-center justify-center p-4 sm:p-8">
                    <div className="w-full max-w-sm rounded-2xl border border-steel-200 bg-white/95 p-5 text-center shadow-lift backdrop-blur sm:p-7">
                      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
                        <Icon name="Clock" className="h-6 w-6" />
                      </span>
                      <h3 className="mt-4 text-xl font-extrabold text-ink">Quote form coming soon</h3>
                      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                        Our online form is almost ready. For now, reach us directly and we&apos;ll
                        send a fast, free quote.
                      </p>
                      <div className="mt-5 flex flex-col gap-2.5">
                        <a
                          href={site.phoneHref}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-3 font-bold text-white transition-colors hover:bg-brand-700"
                        >
                          <Icon name="Phone" className="h-4 w-4 shrink-0" /> {site.phoneDisplay}
                        </a>
                        <a
                          href={`mailto:${site.email}`}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-steel-300 bg-white px-3 py-3 text-[0.8rem] font-bold text-ink transition-colors hover:border-brand-300 hover:text-brand-700 sm:text-sm"
                        >
                          <Icon name="Mail" className="h-4 w-4 shrink-0 text-brand-600" />
                          <span className="break-all">{site.email}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

// Fire-and-forget copy of the lead to the CRM, via our own /api/lead route
// (which forwards it server-side). It never blocks or fails the visitor's
// submission — the Web3Forms email stays the source of truth. `keepalive` lets
// it finish even if the page navigates away.
//
// Filtered sales pitches are still posted, flagged, so the route can log them
// (Vercel function logs) instead of forwarding — that leaves a record to check
// if a real customer ever says they filled in the form and heard nothing.
function sendLeadToCrm(data: Record<string, string>, spam?: SpamReason) {
  if (spam === "honeypot") return;
  try {
    fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({ ...data, page: window.location.href, ...(spam && { spam }) }),
    }).catch(() => {});
  } catch {
    // Never let the CRM copy break the form.
  }
}

// Stands in for the form while forms are off the site (quoteFormEnabled in
// lib/site.ts): the chat widget, which every page loads, takes messages instead.
function MessageUsPanel() {
  // The chat loads after the page, so its button appears once it can open it.
  const canChat = useSyncExternalStore(subscribeChatReady, chatReady, () => false);

  return (
    <div className="flex h-full min-h-[320px] flex-col justify-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-600">
        <Icon name="MessageSquare" className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-ink">Send us a message</h3>
      <p className="mt-2 max-w-md leading-relaxed text-ink-soft">
        Tap the chat button in the bottom corner of your screen and tell us what needs cleaning.
        We&apos;ll get back to you with a free quote, usually the same day.
      </p>
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Button href={site.phoneHref} iconLeft="Phone">
          Call {site.phoneDisplay}
        </Button>
        <Button href={site.smsHref} variant="outline" iconLeft="MessageSquare">
          Text us
        </Button>
        {canChat && (
          <Button type="button" variant="outline" iconLeft="MessageCircle" onClick={() => openChat()}>
            Chat with us
          </Button>
        )}
      </div>
    </div>
  );
}

// "Yes" only when the box was ticked; an unticked checkbox isn't submitted at all.
function consentLabel(value: string | undefined) {
  return value === "yes" ? "Yes" : "No";
}

function ConsentBox({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <label htmlFor={name} className="flex cursor-pointer items-start gap-3 text-[0.8rem] leading-relaxed text-ink-soft">
      <input
        id={name}
        name={name}
        type="checkbox"
        value="yes"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-brand-600"
      />
      <span>{children}</span>
    </label>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-semibold text-ink">
        {label} {required && <span className="text-brand-600">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="rounded-lg border border-steel-300 bg-steel-50 px-4 py-3 text-ink outline-none transition-colors placeholder:text-ink-soft/50 focus:border-brand-500 focus:bg-white"
      />
    </div>
  );
}
