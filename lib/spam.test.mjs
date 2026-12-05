// Regression test for the quote-form spam filter (lib/spam.ts). Run: npm test
//
// SPAM holds pitches that must be filtered, including the real ones that got
// through. LEADS holds realistic customer messages that must never be: a lost
// lead costs far more than a spam email, so when tightening the filter, add
// the new spam here AND check every lead still passes. Each lead below was
// written to sit near a rule's edge (links, out-of-town owners, commercial
// wording, long messages, a surname of Seo...).

import assert from "node:assert/strict";
import { test } from "node:test";
import { pitchSignals, spamReason } from "./spam.ts";

const lead = (fields) => ({
  name: "Jane Smith",
  phone: "(205) 555-0199",
  email: "jane@gmail.com",
  service: "Pressure Washing",
  address: "Hoover, AL",
  message: "",
  ...fields,
});

const SPAM = {
  // Real submissions (Dec 2026), only the part visible in the screenshot.
  "lead-finder tool (real)": lead({
    service: "Soft Washing",
    address: "244 5th Ave",
    message:
      "Hi,\n\nWhat if you could discover new customers, job openings and valuable opportunities without spending hours searching online?\n\nMeet Zenvobird. Our system monitors your chosen websites, forums,",
  }),
  "family office (real)": lead({
    email: "andrew.t.evans@team.auburnunion.co",
    address: "New York",
    message:
      "Hi,\n\nMy family office is looking for one pressure washing company to partner with this year, and you came up because you do soft washing.\n\nNot a pitch, just seeing if it's",
  }),
  "family office, no address": lead({
    address: "",
    message:
      "Hi,\n\nMy family office is looking for one pressure washing company to partner with this year. Not a pitch, just seeing if it's a fit.",
  }),
  "SEO agency": lead({
    message:
      "Hi, I came across your website and noticed it isn't on the first page of Google. We're a digital marketing agency that helps local businesses rank higher.",
  }),
  "AI receptionist": lead({
    message:
      "Are missed calls costing you jobs? Our AI receptionist answers 24/7 and books appointments for you. Want a free trial?",
  }),
  "business funding": lead({
    message: "Your business is pre-approved for up to $250,000 in working capital. No credit check.",
  }),
  "private equity buyer": lead({
    message:
      "We're a private equity-backed group looking to acquire a pressure washing business in Alabama. Would you be open to a conversation about selling your business?",
  }),
  "lead seller": lead({
    message:
      "We send pressure washing companies exclusive homeowner leads in your area. Pay per lead, no contracts. Want 10 free leads?",
  }),
  "web designer": lead({
    message:
      "I'm a web developer and I'd love to redesign your website. Your current site loads slowly and is costing you customers. Worth a quick chat?",
  }),
  "review software": lead({
    message: "Get more 5-star Google reviews on autopilot with our review management software.",
  }),
  "Facebook ads": lead({
    message:
      "Hi there, I help home service businesses like yours book more jobs with done-for-you Facebook ads. Worth a quick chat?",
  }),
  Skool: lead({ message: "Join our free Skool community for business owners who want to grow your business." }),
  "acquisition, 15-minute call": lead({
    message:
      "Hello, we buy and grow established home service companies. Would love to learn more about your business. Do you have time for a 15-minute call this week?",
  }),
  "fancy-text SEO from overseas": lead({
    phone: "+44 7700 900123",
    address: "London",
    message: "Ｂｏｏｓｔ your ＳＥＯ today.",
  }),
  "generic pitch, link, foreign phone": lead({
    phone: "+91 98765 43210",
    address: "",
    message:
      "Hello Sir/Madam, we are a leading offshore team delivering high-quality solutions at affordable rates for companies across the globe. Our experts have years of experience and we would be glad to share our portfolio with you. Kindly visit www.example-solutions.com to learn more about what we do.",
  }),
};

const LEADS = {
  "short driveway": lead({ message: "Need my driveway and sidewalk pressure washed. About 1,200 sq ft." }),
  "no message": lead({ address: "Vestavia Hills" }),
  "came across your website": lead({
    message: "Hi, I came across your website and I'd like a quote for soft washing our two-story vinyl house. Thanks!",
  }),
  "long letter": lead({
    service: "Roof Washing",
    address: "123 Overbrook Rd, Mountain Brook, AL 35213",
    message:
      "Hi,\n\nWe just bought a house in Mountain Brook and the roof has black streaks all over the north side. The previous owners never had it cleaned.\n\nWe'd also like the back patio and the fence done if the price is right. We're home most afternoons.\n\nThanks,\nJane",
  }),
  "long, vague, came across your website": lead({
    message:
      "Hi, I came across your website and I'd like someone to come by and see what needs doing; my husband and I just moved here from Atlanta and we're not sure where to start. Please call me after 5pm any weekday, thanks so much!",
  }),
  "property manager with website": lead({
    service: "Multiple / Not sure",
    address: "Homewood",
    message:
      "We manage 40 units in Homewood and are looking for a vendor to partner with for quarterly pressure washing of breezeways and parking areas. Please send a bid. www.acmepm.com",
  }),
  "realtor with listing link": lead({
    message:
      "Listing at https://www.zillow.com/homedetails/123-Oak-St-Hoover-AL-35226/ goes live next week, seller needs the house washed before photos.",
  }),
  "photo link": lead({ message: "Mildew on the north side. Photos: https://photos.app.goo.gl/AbCdEf123" }),
  "restaurant wants customers": lead({
    address: "Pelham, AL 35124",
    message:
      "We own a restaurant in Pelham. Need the patio and dumpster pad cleaned monthly. A clean patio helps us get more customers!",
  }),
  "church, quick call": lead({
    message: "Our church needs the parking lot and sidewalks cleaned before Easter. Could someone give me a quick call?",
  }),
  "out-of-state owner, local rental": lead({
    phone: "(917) 555-0142",
    address: "New York, NY",
    message: "I own a rental house in Homewood at 123 Elm St that needs the siding washed before new tenants move in.",
  }),
  "out-of-state manager with website": lead({
    address: "Atlanta, GA 30301",
    message: "We manage a shopping center in Hoover and need the sidewalks washed. www.pmco.com",
  }),
  "out-of-state owner, photos": lead({
    address: "Brooklyn NY",
    message: "Rental in Hoover, photos here https://photos.app.goo.gl/x1",
  }),
  "surname Seo": lead({ name: "Jun Seo", message: "Please wash the house and deck. Thanks, Jun Seo" }),
  "phone typo": lead({ phone: "205-555-019", message: "Roof cleaning quote please" }),
  "phone with extension": lead({ phone: "205-555-0199 ext 12", message: "Office building, front walkway" }),
  "what if you could come Saturday": lead({ message: "What if you could come Saturday instead of Friday?" }),
  "missed call": lead({ message: "I saw a missed call from your number, call me back about the roof quote." }),
  "job seeker": lead({ message: "Do you have any job openings? I have 3 years of experience pressure washing." }),
  "HOA board": lead({
    message:
      "I'm on our HOA board; our community has 120 homes and we're looking for a company to partner with for sidewalks and the entrance sign.",
  }),
  "small business owners with website": lead({
    message: "We are small business owners and need our storefront washed. www.ourshop.com",
  }),
  "our system (AC)": lead({ message: "Please don't spray near our system, the AC unit is on the left side." }),
  "gate code, meet Mike": lead({
    message: "We have an automated gate, code is 1234. Meet Mike. The dog is friendly.",
  }),
  "moved from New York": lead({
    address: "Birmingham",
    message: "We just moved from New York and need the house cleaned up before we sell.",
  }),
  "street names that are states": lead({ address: "1200 Georgia Road, Birmingham", message: "Driveway" }),
  "court address": lead({ address: "123 Oak Ct", message: "Back porch and steps" }),
  "court, no number": lead({ address: "Oak Ct", message: "Back porch and steps" }),
  "ZIP only": lead({ address: "35244" }),
  "NE avenue": lead({ address: "5th Ave NE, Birmingham", message: "Storefront" }),
  "email in message": lead({ message: "Email me the quote at jane.smith@gmail.com please, I'm at work all day." }),
  "commercial, open to a call": lead({
    message:
      "Do you do commercial? Our office building at 2000 Morris Ave needs the windows and front entrance cleaned. Would you be open to a call to discuss scope?",
  }),
  "company website in message": lead({
    message: "My company is moving into a new building and we want the exterior washed. Our website is example.com if you need info.",
  }),
  "long Spanish message": lead({
    message:
      "Hola, buenas tardes. Necesito que alguien venga a ver mi casa porque tiene mucho moho en las paredes de afuera y también en la entrada. Vivo aquí con mi familia desde hace tres años y nunca la hemos limpiado. Por favor llámenme cuando puedan, gracias.",
  }),
  "real estate investor": lead({
    message: "I'm a real estate investor with 5 rentals in Bessemer and need the roofs cleaned. Can you give me a bulk price?",
  }),
  "buying a business property": lead({
    message: "We're buying a small business property on 3rd Ave and want the outside cleaned before we open.",
  }),
  "sorry about the missed calls": lead({ message: "Sorry about the missed calls, I was at work. Still need the driveway done!" }),
  "salon owners wanting clients, with website": lead({
    message:
      "We're small business owners and want our storefront to look nice to attract more clients. www.oursalon.com",
  }),
  "restaurant owners, website": lead({
    message: "As small business owners, a clean patio helps us get more customers. www.joesgrill.com",
  }),
  "out-of-state landlord, came across website, company link": lead({
    address: "New York, NY 10001",
    message: "I came across your website. I manage a rental in Hoover that needs a house wash. My company: www.nyprops.com",
  }),
  "out-of-state buyer of a business property": lead({
    address: "Atlanta, GA",
    message: "We're buying a small business property in Hoover and want the outside cleaned before we open.",
  }),
  "out-of-state landlord, meet the tenant": lead({
    address: "Chicago, IL",
    message: "Meet John. The tenant will let you in to the back yard.",
  }),
  "commercial, open to a conversation, website": lead({
    message:
      "We're small business owners with three locations. Are you open to a conversation about ongoing service? www.ourstores.com",
  }),
  "property manager, business opportunity": lead({
    message:
      "Great business opportunity for you: we manage 50 properties and need a reliable pressure washing vendor. Details at www.bigpm.com",
  }),
  "wants to know more about the company": lead({
    message: "I'd like to know more about your company's insurance before we schedule. Worth a quick call?",
  }),
};

for (const [label, fields] of Object.entries(SPAM)) {
  test(`filters spam: ${label}`, () => {
    const { score, signals } = pitchSignals(fields);
    assert.equal(spamReason(fields), "sales-pitch", `score ${score} [${signals.join(", ")}]`);
  });
}

for (const [label, fields] of Object.entries(LEADS)) {
  test(`keeps lead: ${label}`, () => {
    const { score, signals } = pitchSignals(fields);
    assert.equal(spamReason(fields), null, `score ${score} [${signals.join(", ")}]`);
  });
}

test("no single phrase is enough on its own", () => {
  for (const message of [
    "We offer SEO services.",
    "Improve your SEO rankings.",
    "My family office invests locally.",
    "Not a pitch!",
    "Try our platform.",
    "Our dedicated staff will open the gate for the house wash.",
  ]) {
    assert.equal(spamReason(lead({ message })), null, message);
  }
});

test("honeypots and the speed check still apply", () => {
  assert.equal(spamReason(lead({ botcheck: "on" })), "honeypot");
  assert.equal(spamReason(lead({ extra_info: "http://spam.example" })), "honeypot");
  assert.equal(spamReason(lead({}), { elapsedMs: 1200 }), "too-fast");
  assert.equal(spamReason(lead({}), { elapsedMs: 9000 }), null);
});
