import { pitchSignals, spamReason } from "@/lib/spam";

// Forwards quote-form leads to the CRM's lead-intake webhook.
//
// The browser posts here (same origin, so no CORS) and this server-side hop
// sends the CRM a normal `application/json` POST. Doing it from the server also
// keeps the webhook URL out of the public bundle and puts any delivery failure
// in the Vercel function logs instead of silently in a visitor's browser.
//
// Override the destination with CRM_WEBHOOK_URL in Vercel; set it to an empty
// string to switch CRM forwarding off.
const CRM_WEBHOOK_URL =
  process.env.CRM_WEBHOOK_URL ?? "https://bluestone-leadrec.andersononeal05.workers.dev/";

const FIELDS = ["name", "phone", "email", "service", "address", "message"] as const;
const MAX_FIELD_LENGTH = 5000;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  // Spam (see lib/spam.ts) → pretend all is well, forward nothing. The browser
  // flags what it caught; this re-runs the content checks for anything posted
  // here directly. Filtered pitches are logged so a false positive can be found.
  const spam = body.spam || spamReason(body);
  if (spam === "honeypot" || body.botcheck) return Response.json({ ok: true });

  const lead: Record<string, string> = {};
  for (const field of FIELDS) {
    const value = body[field];
    lead[field] = typeof value === "string" ? value.trim().slice(0, MAX_FIELD_LENGTH) : "";
  }
  if (!lead.name && !lead.phone && !lead.email) {
    return Response.json({ ok: false, error: "Missing contact details" }, { status: 400 });
  }

  if (spam) {
    // The signals say which rules fired, so a wrongly filtered customer can be
    // traced to the rule to loosen in lib/spam.ts.
    const { score, signals } = pitchSignals(body);
    console.info(
      `Filtered quote-form spam (${String(spam).slice(0, 40)}; score ${score}: ${signals.join(", ") || "none"}): ${lead.name} <${lead.email}> ${lead.phone} | ${lead.address} | ${lead.message.slice(0, 300)}`
    );
    return Response.json({ ok: true, forwarded: false });
  }

  if (!CRM_WEBHOOK_URL) return Response.json({ ok: true, forwarded: false });

  const payload = {
    ...lead,
    source: "website-quote-form",
    page: typeof body.page === "string" ? body.page.slice(0, 500) : "",
    // Text-message consent from the form's opt-in boxes (unticked boxes aren't
    // sent at all). Kept with the lead as the record of consent.
    smsConsent: body.sms_consent === "yes",
    smsMarketingConsent: body.sms_marketing === "yes",
    submittedAt: new Date().toISOString(),
  };

  try {
    const res = await fetch(CRM_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`CRM webhook responded ${res.status}: ${(await res.text()).slice(0, 500)}`);
      return Response.json({ ok: false, error: "CRM rejected the lead" }, { status: 502 });
    }
  } catch (err) {
    console.error("CRM webhook request failed:", err);
    return Response.json({ ok: false, error: "CRM unreachable" }, { status: 502 });
  }

  return Response.json({ ok: true, forwarded: true });
}
