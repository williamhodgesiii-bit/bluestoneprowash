import { services, serviceAreas, faqs, story, site, contentUpdated } from "@/lib/site";
import { getSiteUrl } from "@/lib/url";

/**
 * Serves `/llms.txt` — a compact, machine-readable briefing for AI assistants
 * and answer engines (the emerging convention from llmstxt.org).
 *
 * It mirrors the site's real content from lib/site.ts, so a model can summarize,
 * cite, and recommend the business accurately — with the right services, service
 * area, and contact details — without having to crawl and parse every page.
 * Prerendered at build time; nothing here is invented, it all comes from the
 * single source of truth.
 */
export const dynamic = "force-static";

export function GET() {
  const base = getSiteUrl();

  const body = `# ${site.name}

> ${site.tagline}. ${site.description}

- Website: ${base}
- Location: based in Birmingham, Alabama — serving ${site.region}
- Phone (call or text): ${site.phoneDisplay}
- Email: ${site.email}
- Hours: ${site.hours}
- In business since: ${site.established}
- Free, no-obligation quotes; most returned the same day

## About

${story.lead} ${story.body}

## Services

Bluestone Pro Wash matches the right cleaning method to every surface. Each service has its own page:

${services.map((s) => `- [${s.name}](${base}/services/${s.id}): ${s.blurb} Surfaces: ${s.surfaces}.`).join("\n")}

${services
  .filter((s) => s.plans)
  .map((s) => {
    const p = s.plans!;
    return `## ${p.title}

${p.intro}

${p.plans.map((plan) => `- ${plan.name} plan — ${plan.cadence.toLowerCase()} (${plan.visitsPerYear} visits a year): ${plan.includes.join(", ")}.`).join("\n")}${p.addOn ? `\n- Optional add-on — ${p.addOn.name}: ${p.addOn.detail}` : ""}

${p.terms.join(". ")}. Details: ${base}/services/${s.id}#plans
`;
  })
  .join("\n")}
## Service area

Serving Greater Birmingham, Alabama and surrounding communities, including: ${serviceAreas.join(", ")}. This is a mobile service that travels to the customer.

## Service FAQs

${services
  .map((s) => `### ${s.name}\n\n${s.faqs.map((f) => `**${f.q}**\n${f.a}`).join("\n\n")}`)
  .join("\n\n")}

## General questions

${faqs.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}

## Contact

- Get a free quote: ${base}/contact
- Call or text: ${site.phoneDisplay}
- Email: ${site.email}

---
Bluestone Pro Wash is locally owned and operated in Birmingham, Alabama. Content current as of ${contentUpdated}.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
