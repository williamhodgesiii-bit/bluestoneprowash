/**
 * Spam screening for the quote form, shared by the browser (before anything is
 * sent) and the /api/lead route (before anything reaches the CRM).
 *
 * Every check is invisible to real customers. They are deliberately cautious:
 * a lead silently thrown away costs far more than one spam email, so nothing
 * here rejects a submission on a single weak signal.
 */

export type SpamReason = "honeypot" | "too-fast" | "sales-pitch";

/** Hidden text input that people never see; bots fill in every field they find. */
export const HONEYPOT_FIELD = "extra_info";

/**
 * Nobody types a name, phone, email and picks a service in under 3 seconds
 * (even with autofill), but form-filling bots routinely do.
 */
export const MIN_FILL_MS = 3000;

// Phrases that show up in sales pitches sent through contact forms (marketing
// agencies, "communities", SEO, funding, AI receptionists) and almost never in
// a homeowner asking about a wash. Each pattern counts once. It takes
// PITCH_THRESHOLD different ones to flag a message, so a customer who happens
// to use one of these phrases still gets through.
const PITCH_PATTERNS: RegExp[] = [
  /\bskool\b/,
  /\bseo\b/,
  /\bbacklinks?\b/,
  /\bdigital marketing\b/,
  /\bmarketing (agency|services|team|strategy|campaigns?)\b/,
  /\bsocial media (management|marketing|growth)\b/,
  /\b(web|website) (design|development|redesign)\b/,
  /\blead gen(eration)?\b/,
  /\bappointment setting\b/,
  /\bfirst page (of|on) google\b/,
  /\b(google|search) rankings?\b/,
  /\brank (higher|#?1|first)\b/,
  /\b(grow|growing|scale|scaling) your (business|company|revenue|brand)\b/,
  /\b(business|home service|service|trades?) owners\b/,
  // Not "our community" on its own: HOA and neighborhood leads say that.
  /\bour (agency|platform)\b/,
  /\bjoin (our|the) (community|group|network)\b/,
  /\bvirtual assistants?\b/,
  /\bai (receptionist|agent|assistant|chatbot|voice)\b/,
  /\bmissed calls\b/,
  /\bmerchant cash\b|\bbusiness (funding|loans?|line of credit)\b/,
  /\b(i|we) (came across|stumbled upon|noticed) your (website|site|business|company|listing|profile)\b/,
  /\bunsubscribe\b|\breply (stop|no) to\b/,
];
const PITCH_THRESHOLD = 2;

function pitchScore(text: string): number {
  const haystack = text.toLowerCase();
  return PITCH_PATTERNS.reduce((n, re) => (re.test(haystack) ? n + 1 : n), 0);
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * Returns why a submission looks like spam, or null if it looks like a real
 * lead. `elapsedMs` (time since the form appeared) is only known in the
 * browser; leave it out on the server.
 */
export function spamReason(
  fields: Record<string, unknown>,
  { elapsedMs }: { elapsedMs?: number } = {}
): SpamReason | null {
  if (fields.botcheck || str(fields[HONEYPOT_FIELD]).trim()) return "honeypot";
  if (elapsedMs !== undefined && elapsedMs < MIN_FILL_MS) return "too-fast";
  if (pitchScore(`${str(fields.name)}\n${str(fields.message)}`) >= PITCH_THRESHOLD) {
    return "sales-pitch";
  }
  return null;
}
