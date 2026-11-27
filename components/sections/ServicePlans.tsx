import Link from "next/link";
import { Icon } from "../ui/Icon";
import type { ServicePlans as Plans } from "@/lib/site";

/**
 * Recurring plans for a service (e.g. window cleaning), shown on that
 * service's page. All content comes from `plans` in lib/site.ts.
 *
 * Cards sit side by side from md up; the add-on spans the row under the two
 * plans on tablets and joins them as a third column on desktop.
 */
export function ServicePlans({ plans }: { plans: Plans }) {
  return (
    <div id="plans" className="mt-10 scroll-mt-28 border-t border-steel-200 pt-8 sm:mt-14 sm:pt-10">
      <span className="kicker text-brand-600">Service plans</span>
      <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-[1.7rem]">
        {plans.title}
      </h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">{plans.intro}</p>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.plans.map((p) => (
          <div key={p.name} className="flex flex-col rounded-xl border border-steel-200 bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="kicker text-[0.68rem] text-steel-400">{p.cadence}</span>
                <h3 className="mt-2 text-xl font-extrabold tracking-tight text-ink">{p.name} plan</h3>
              </div>
              <div className="shrink-0 rounded-lg bg-brand-50 px-3 py-2 text-center text-brand-700">
                <div className="text-2xl font-extrabold leading-none tabular-nums">{p.visitsPerYear}</div>
                <div className="mt-1 text-[0.62rem] font-bold uppercase tracking-wide">visits / yr</div>
              </div>
            </div>

            <ul className="mb-6 mt-5 flex flex-col gap-2">
              {p.includes.map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-sm font-medium text-ink">
                  <Icon name="Check" className="h-4 w-4 shrink-0 text-brand-600" strokeWidth={3} />
                  {item}
                </li>
              ))}
            </ul>

            <Link
              href="/contact"
              className="group mt-auto inline-flex items-center gap-1.5 border-t border-steel-100 pt-4 text-sm font-bold text-brand-700 hover:text-brand-600"
            >
              Get a quote for this plan
              <Icon name="ArrowRight" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        ))}

        {plans.addOn && (
          <div className="flex flex-col justify-center rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/60 p-6 md:col-span-2 lg:col-span-1">
            <span className="kicker text-[0.68rem] text-brand-600">Optional add-on</span>
            <h3 className="mt-2 text-xl font-extrabold tracking-tight text-ink">{plans.addOn.name}</h3>
            <p className="mt-2.5 text-[0.95rem] leading-relaxed text-ink-soft">{plans.addOn.detail}</p>
          </div>
        )}
      </div>

      <ul className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6">
        {plans.terms.map((t) => (
          <li key={t} className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Icon name="BadgeCheck" className="h-4 w-4 shrink-0 text-brand-600" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}
