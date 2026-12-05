/**
 * Spam screening for the quote form, shared by the browser (before anything is
 * sent) and the /api/lead route (before anything reaches the CRM).
 *
 * Every check is invisible to real customers. They are deliberately cautious:
 * a lead silently thrown away costs far more than one spam email, so nothing
 * here rejects a submission on a single signal.
 *
 * Sales pitches are caught by adding up signals (see `pitchSignals`). Each one
 * has a weight: 1 for things a homeowner asking about a wash essentially never
 * writes ("family office", "SEO services", an address in New York), 0.5 for
 * things a real customer might ("I came across your website", a link). A
 * submission is only filtered at PITCH_THRESHOLD, so it always takes at least
 * two independent signals. lib/spam.test.mjs holds real-world spam that must be
 * caught and realistic customer messages that must not be: run `npm test`
 * after changing anything here.
 */

export type SpamReason = "honeypot" | "too-fast" | "sales-pitch";

/** Hidden text input that people never see; bots fill in every field they find. */
export const HONEYPOT_FIELD = "extra_info";

/**
 * Nobody types a name, phone, email and picks a service in under 3 seconds
 * (even with autofill), but form-filling bots routinely do.
 */
export const MIN_FILL_MS = 3000;

/** Score at which a submission is treated as a sales pitch. No single signal reaches it. */
export const PITCH_THRESHOLD = 2;

type Rule = readonly [label: string, weight: number, pattern: RegExp];

// Phrases from sales pitches sent through contact forms: marketing agencies,
// lead sellers, software and AI tools, lenders, and investors looking to buy
// the business. Matched against the lowercased name, address and message.
//
// Before adding one, picture a homeowner, landlord, realtor, HOA board member
// or restaurant owner asking for a quote. If they could plausibly write it,
// give it 0.5 or leave it out. Words commercial customers really use are
// deliberately absent: partner, vendor, contract, "our company", "quick call".
const PHRASES: Rule[] = [
  // Marketing, SEO and websites
  ["seo", 1, /\bseo (services|agency|company|experts?|specialists?|optimi[sz]ation|rankings?|audit|packages?)\b/],
  ["backlinks", 1, /\bbacklinks?\b|\bguest posts?\b|\bdomain authority\b/],
  ["marketing", 1, /\bdigital marketing\b|\bmarketing (agency|services|team|strategy|campaigns?|experts?|solutions?)\b/],
  ["social-media", 1, /\bsocial media (management|marketing|growth|manager|presence)\b/],
  ["web-design", 1, /\b(web|website) (design|development|redesign|designer|developer)\b/],
  ["redesign", 1, /\b(redesign|revamp|rebuild) your (website|site)\b/],
  ["rankings", 1, /\b(google|search|maps?) rankings?\b|\brank(ing)? (higher|#?1|first|on google)\b|\b(first|top|front) page (of|on) google\b/],
  ["traffic", 1, /\b(website|organic|web|site) traffic\b/],
  ["ads", 1, /\b(done[- ]for[- ]you|run|running|manage|managing) (your )?(google|facebook|meta|instagram|paid|ppc) ads\b|\bppc\b|\bad spend\b/],
  ["google-profile", 1, /\bgoogle (my )?business (profile )?(optimi[sz]ation|management|ranking)\b|\b(gmb|gbp)\b/],
  ["reviews", 1, /\b(review|reputation) (generation|management|software|platform|automation)\b|\bget (you )?more (5[- ]star |five[- ]star |google )+reviews\b/],

  // Lead generation and "more customers"
  ["lead-gen", 1, /\blead gen(eration)?\b|\bappointment sett(ing|ers?)\b|\bpay[- ]per[- ](lead|click|call)\b/],
  ["leads", 1, /\b(more|new|exclusive|qualified|pre[- ]?qualified|warm|hot|free|homeowner) leads\b/],
  // Pitches promise *you* customers; a shop owner might say a clean patio
  // helps *us* get more customers, so that wording only counts for half.
  ["more-customers", 1, /\b(get|bring|send|find|land|win) you (more|new|extra) (customers|clients|jobs)\b|\b(discover|discovering|find|finding) new (customers|clients)\b|\bhelp you (get|find|attract|win|land) (more|new) (customers|clients|jobs)\b/],
  ["more-jobs", 1, /\b(book|booking|land|landing|win|winning) (you )?(more|new|extra) (jobs|appointments|bookings)\b/],
  ["more-clients", 0.5, /\b(get|getting|attract|attracting|bring in|win) (more|new) (customers|clients)\b|\b(more|new) clients\b/],
  ["costing-you", 1, /\bcost(ing)? you (customers|clients|jobs|leads|sales)\b/],
  ["fill-calendar", 1, /\b(fill|filling|pack|packing) your (calendar|schedule|pipeline)\b/],
  ["grow-business", 1, /\b(grow|growing|scale|scaling) your (business|company|revenue|brand|sales)\b|\b(increase|boost|double|triple) your (revenue|sales|profits?|bookings|roi)\b|\broi\b/],
  ["opportunities", 1, /\b(growth|valuable|investment|lucrative|untapped|revenue) opportunit(y|ies)\b/],
  // A property manager dangling a big contract might call it one of these.
  ["business-opportunity", 0.5, /\b(business|new|partnership) opportunit(y|ies)\b/],
  ["job-openings", 1, /\bjob (openings|postings|boards?|leads)\b/],
  ["businesses-like-yours", 1, /\b(businesses|companies) like yours\b/],
  ["we-help", 1, /\b(we|i) (help|work with|serve|specialize in helping) (pressure washing|power washing|soft washing|exterior cleaning|window cleaning|cleaning|home service|local|small|service)[a-z ]{0,20}\b(businesses|companies|owners|pros|contractors)\b/],
  ["owners", 0.5, /\b(business|home service|service|trades?|contractor|company) owners\b/],
  ["skool", 1, /\bskool\b/],
  ["community", 1, /\bjoin (our|the|my) (free )?(community|group|network|mastermind)\b|\bour agency\b/],

  // Software, AI and outsourcing
  ["ai-tool", 1, /\bai[- ]?(receptionist|agent|assistant|chatbot|voice|calling|employee|sales|powered)\b|\bchatbot\b/],
  ["assistants", 1, /\b(virtual|offshore) (assistants?|staff|vas?)\b|\b(remote|dedicated) (assistants?|vas?)\b/],
  ["our-software", 1, /\bour (new )?(software|platform|app|tool|solution|technology|crm)\b|\bcrm\b|\bsaas\b/],
  // Only the bare words, never "our sprinkler system", and even then a
  // customer might mean the AC: half weight.
  ["our-system", 0.5, /\bour system\b/],
  ["demo", 1, /\bfree trial\b|\b(book|schedule|see|watch|request|get) a (free |quick |short |personali[sz]ed )?demo\b|\bon autopilot\b/],
  ["monitoring", 1, /\b(monitors?|monitoring|scans?|scanning|tracks?|tracking|scrapes?|scraping) (your |the |thousands of |millions of |hundreds of )?(chosen |favorite |target |selected )?(websites|forums|social media|online communities|reddit|facebook groups|the internet|the web)\b/],
  ["hours-searching", 1, /\bwithout spending hours\b|\bhours (searching|scrolling|looking) (online|for (leads|customers|clients|jobs))\b/],
  ["what-if", 1, /\bwhat if you could (discover|find|grow|double|triple|automate|never|stop|win|land|book|attract|reach|capture|turn)\b/],
  ["missed-calls", 0.5, /\bmissed calls\b/],

  // Investors, buyers and lenders
  ["investor", 1, /\bfamily office\b|\bprivate equity\b|\bsearch fund\b/],
  ["acquisition", 1, /\bacquisitions?\b|\b(acquire|acquiring|buy|buying|purchase|purchasing|invest in|investing in) (and (grow|scale|build) )?(your|a|an|one|local|established|small|profitable) ([a-z'-]+ ){0,3}(business|company|businesses|companies|operation)\b(?! (property|properties|building|space|location|center|park|lot))|\bsell(ing)? your (business|company)\b|\bexit (strategy|plan)\b|\bsuccession plan(ning)?\b|\bvalue of your (business|company)\b/],
  ["funding", 1, /\bmerchant cash\b|\bbusiness (funding|loans?|line of credit)\b|\bworking capital\b|\bsba loans?\b|\bequipment financing\b/],
  ["finance-offer", 1, /\bpre[- ]?approved (for|up to)\b|\bno credit check\b|\bmerchant services\b|\bcredit card processing\b|\bemployee retention credit\b|\berc (refund|credit|claim)s?\b/],
  ["about-your-business", 0.5, /\b(learn|hear) more about your business\b/],

  // Cold-outreach conventions
  ["not-a-pitch", 1, /\bnot (a|another) (sales )?pitch\b|\bisn't a (sales )?pitch\b/],
  // Commercial customers ask for calls too, so asking for one is only half.
  ["call-ask", 0.5, /\bworth a (quick |short |brief )?(call|chat|conversation)\b|\bopen to (a )?(quick |short |brief )?(chat|conversation|exploring)\b|\b(hop|jump) on a (quick |short |brief )?(call|zoom)\b/],
  ["meeting-link", 1, /\b\d+[- ]?min(ute)?s? (call|chat|zoom|meeting|demo)\b|\bcalendly\b|\bbook a (time|slot) on my calendar\b/],
  ["unsubscribe", 1, /\bunsubscribe\b|\bopt[- ]out\b|\breply "?(stop|remove)"?\b|\breply no to\b/],
  ["came-across", 0.5, /\b(i|we) (came across|stumbled (upon|across)) your (website|site|business|company|listing|profile|page)\b/],
];

// Matched against the original casing.
const CASED_PHRASES: Rule[] = [
  // Capitals only, so a customer named Seo signing off is never counted.
  ["seo", 1, /\bSEO\b/],
  // "Meet Zenvobird. Our system…" introducing a product. Half, because a
  // landlord might write "Meet John. The tenant will let you in."
  ["meet-product", 0.5, /(?:^|\n|[.!?] )Meet [A-Z][A-Za-z0-9]*(?: [A-Z][A-Za-z0-9]*)?[.,:!-] ?(Our|It|We|This|The|A|An|They|Your)\b/],
];

// Words that turn up when someone describes the job they want done. A long
// message with none of them is about something other than cleaning.
const JOB_WORDS =
  /\b(wash\w*|clean\w*|pressure|power|soft|spray\w*|rins\w*|bleach|chemicals?|house|home|roof\w*|shingles?|driveway|sidewalks?|walkways?|patio|deck|porch|fence|siding|brick|stucco|vinyl|hardie|stone|concrete|pavers?|gutters?|windows?|screens?|pool|garage|shed|steps|stairs|mold|mildew|algae|moss|lichen|stains?|streaks?|dirt\w*|grime|pollen|rust|sq\.? ?ft|square (feet|foot)|stor(y|ies)|quote|estimate|bid|price|pricing|cost|how much|schedule|availab\w*|appointment|rental|tenants?|move[- ]?(out|in)|listing|realtor|hoa|building|storefront|parking|property|properties|apartment|condo|townhouse|church|restaurant|office|warehouse|dumpster|exterior|interior|surface|plants?|landscap\w*|yard|lawn|come out|take a look|look at)\b/;
const OFF_TOPIC_MIN_LENGTH = 250;

// Links to photos, maps and property listings are what customers share; they
// don't count. Anything else is a link to the sender's own site.
const LINK = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|io|co|ai|app|biz|info|xyz|online|site|agency|tech|pro|us)\b(?:\/\S*)?/g;
const CUSTOMER_LINK =
  /photos\.app\.goo\.gl|photos\.google\.|goo\.gl\/maps|maps\.app\.goo\.gl|maps\.google\.|google\.com\/maps|maps\.apple\.com|icloud\.com|dropbox\.com|drive\.google\.com|imgur\.com|zillow\.com|realtor\.com|redfin\.com|trulia\.com|homes\.com/;

const OTHER_STATES = new Set(
  "ak az ar ca co ct de dc fl ga hi id il in ia ks ky la me md ma mi mn ms mo mt ne nv nh nj nm ny nc nd oh ok or pa ri sc sd tn tx ut vt va wa wv wi wy".split(" ")
);
// Two-letter codes that are also street words ("Oak Ct", "5th Ave NE"): only
// trusted after a comma or before a ZIP code, never as a bare last word.
const AMBIGUOUS_STATES = new Set(["ct", "ne"]);
// Places that can't be a Greater Birmingham property: other states, big cities
// elsewhere, and countries that contact-form spam is sent from. Matched only
// as a whole address segment, so "Georgia Rd" or "New York Ave" never count.
const OTHER_PLACES = new Set([
  "alaska", "arizona", "arkansas", "california", "colorado", "connecticut", "delaware",
  "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa", "kansas",
  "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan", "minnesota",
  "mississippi", "missouri", "montana", "nebraska", "nevada", "new hampshire", "new jersey",
  "new mexico", "new york", "north carolina", "north dakota", "ohio", "oklahoma", "oregon",
  "pennsylvania", "rhode island", "south carolina", "south dakota", "tennessee", "texas",
  "utah", "vermont", "virginia", "washington", "west virginia", "wisconsin", "wyoming",
  "new york city", "nyc", "manhattan", "brooklyn", "queens", "bronx", "los angeles",
  "san francisco", "san diego", "san jose", "chicago", "philadelphia", "phoenix",
  "las vegas", "seattle", "denver", "boston", "miami", "orlando", "tampa", "atlanta",
  "nashville", "memphis", "new orleans", "detroit", "austin", "toronto", "vancouver",
  "montreal", "london", "dubai", "sydney", "melbourne", "singapore", "hong kong",
  "mumbai", "delhi", "new delhi", "bangalore", "bengaluru", "karachi", "lahore",
  "islamabad", "dhaka", "manila", "lagos", "canada", "uk", "united kingdom", "england",
  "india", "pakistan", "bangladesh", "philippines", "nigeria", "australia", "uae",
  "united arab emirates", "vietnam", "indonesia", "egypt", "kenya", "south africa",
]);
const ALABAMA = /\balabama\b|(^|[\s,])al\.?(\s+\d{5}(-\d{4})?)?$|\b3[56]\d{3}\b/;
// An out-of-town owner who says where the property is ("my rental in Hoover")
// isn't out of area. Wider than serviceAreas in lib/site.ts on purpose.
const LOCAL_PLACE =
  /\b(alabama|birmingham|hoover|vestavia|mountain brook|homewood|pelham|helena|chelsea|alabaster|greystone|inverness|trussville|gardendale|calera|bessemer|hueytown|irondale|leeds|moody|fultondale|center point|clay|pinson|mount olive|forestdale|tarrant|midfield|fairfield|montevallo|columbiana|wilsonville|indian springs|meadowbrook|liberty park|cahaba heights|oak mountain|lake purdy|jefferson county|shelby county|35\d{3})\b|, al\b/;

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Folds look-alike characters, invisible characters and line breaks so phrases still match. */
function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[­​-‍⁠﻿]/g, "")
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when the property address clearly points outside Alabama (e.g. "New York"). */
function outOfArea(address: string): boolean {
  const a = address.toLowerCase().replace(/\.(?=\s|,|$)/g, "");
  if (!a || ALABAMA.test(a)) return false;
  // A ZIP code at the end that isn't Alabama's (350xx-369xx).
  if (/\b\d{5}(-\d{4})?$/.test(a)) return true;
  const segments = a.split(",").map((s) => s.trim()).filter(Boolean);
  // With commas, the first part is the street; look at city/state/country parts.
  const places = segments.length > 1 ? segments.slice(1) : segments;
  return places.some((segment) => {
    const place = segment.replace(/\s+\d{5}(-\d{4})?$/, "").trim();
    if (OTHER_PLACES.has(place)) return true;
    if (segments.length > 1 && OTHER_STATES.has(place)) return true;
    // "Brooklyn NY", "New York NY": a place name followed by another state's
    // code. A street ("123 Oak Ct") starts with a number, so it never counts.
    const m = place.match(/^([a-z][a-z .'-]*?)\s+([a-z]{2})$/);
    return !!m && OTHER_STATES.has(m[2]) && !AMBIGUOUS_STATES.has(m[2]);
  });
}

/** 1 for a non-US number, 0.5 for one that can't be a real US number, else 0. */
function phoneWeight(phone: string): number {
  const p = phone.trim();
  if (!p) return 0;
  if (/^(\+|00)\s*[02-9]/.test(p)) return 1;
  let digits = p.replace(/\s*(x|ext\.?|extension)\s*\d+$/i, "").replace(/\D/g, "");
  if (digits.length === 11 && digits[0] === "1") digits = digits.slice(1);
  if (digits.length !== 10) return 0.5;
  // US area codes and exchanges never start with 0 or 1.
  if (/^[01]|^\d{3}[01]/.test(digits) || /^(\d)\1{9}$/.test(digits)) return 0.5;
  return 0;
}

/**
 * The sales-pitch signals a submission shows, each with its weight. Exported
 * so the server can log why something was filtered.
 */
export function pitchSignals(fields: Record<string, unknown>): { score: number; signals: string[] } {
  const name = normalize(str(fields.name));
  const address = normalize(str(fields.address));
  const message = normalize(str(fields.message));
  const text = `${name}\n${address}\n${message}`;
  const lower = text.toLowerCase();

  // Each label counts once, at its highest weight.
  const found = new Map<string, number>();
  const add = (label: string, weight: number) =>
    found.set(label, Math.max(weight, found.get(label) ?? 0));

  for (const [label, weight, re] of PHRASES) if (re.test(lower)) add(label, weight);
  for (const [label, weight, re] of CASED_PHRASES) if (re.test(text)) add(label, weight);

  if (outOfArea(address) && !LOCAL_PLACE.test(lower)) add("out-of-area", 1);

  const phone = phoneWeight(str(fields.phone));
  if (phone) add(phone === 1 ? "foreign-phone" : "invalid-phone", phone);

  // Email addresses look like links ("gmail.com"); take them out first.
  const links = `${name} ${message}`.toLowerCase().replace(/\S+@\S+/g, " ").match(LINK) ?? [];
  if (links.some((link) => !CUSTOMER_LINK.test(link))) add("link", 0.5);

  const lowerMessage = message.toLowerCase();
  if (lowerMessage.length >= OFF_TOPIC_MIN_LENGTH && !JOB_WORDS.test(lowerMessage)) {
    add("off-topic", 0.5);
  }

  let score = 0;
  for (const weight of found.values()) score += weight;
  return { score, signals: [...found.keys()] };
}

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
  if (pitchSignals(fields).score >= PITCH_THRESHOLD) return "sales-pitch";
  return null;
}
