import { Container } from "./Container";
import { PageHero } from "./PageHero";

/** Shared layout for the privacy policy and terms pages: a hero, then readable text. */
export function LegalPage({
  title,
  intro,
  effective,
  children,
}: {
  title: string;
  intro: string;
  /** Human-readable date the current wording took effect, e.g. "December 14, 2026". */
  effective: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <PageHero kicker="Legal" title={title} intro={intro} />
      <section className="bg-white py-10 sm:py-14">
        <Container>
          <div className="mx-auto max-w-3xl leading-relaxed text-ink-soft [&_a]:font-semibold [&_a]:text-brand-700 [&_a]:hover:text-brand-600 [&_h2]:mt-10 [&_h2]:scroll-mt-28 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:tracking-tight [&_h2]:text-ink [&_h3]:mt-6 [&_h3]:font-bold [&_h3]:text-ink [&_li]:mt-1.5 [&_p]:mt-3 [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
            <p className="mt-0! text-sm font-medium">Effective {effective}</p>
            {children}
          </div>
        </Container>
      </section>
    </>
  );
}
