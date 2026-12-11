import { Check, Lock, Sparkles, Unlock } from "lucide-react";
import type { PackageDto } from "@devashish/shared";
import { cn, formatInr } from "@/lib/utils";

function formatValidity(days?: number | null): string {
  if (!days) return "Lifetime access";
  if (days % 365 === 0) {
    const years = days / 365;
    return years === 1 ? "1 year access" : `${years} years access`;
  }
  if (days % 30 === 0) {
    const months = days / 30;
    return months === 1 ? "1 month access" : `${months} months access`;
  }
  return `${days} days access`;
}

export function PackagePlanCard({
  pkg,
  footerAction,
  showCreditsMeta = false,
  highlighted = false,
  coverage,
}: {
  pkg: PackageDto;
  footerAction: React.ReactNode;
  showCreditsMeta?: boolean;
  highlighted?: boolean;
  /** Live directory size, shown so buyers see what exists today. */
  coverage?: { verifiedVendors: number; cities: string[] } | null;
}) {
  const catNames = pkg.includedCategoryNames ?? [];
  const unlockAll = pkg.unlockAllCategories === true;
  const socialUnlocked = pkg.includeMarketingSocial !== false;
  const csvUnlocked = pkg.allowCsvExport !== false;
  const featured = pkg.isFeatured || highlighted;

  return (
    <div
      className={cn(
        "card-hover-lift relative flex h-full flex-col rounded-2xl border bg-surface",
        featured
          ? "border-indigo shadow-lifted ring-1 ring-indigo md:-my-3 md:py-3"
          : "border-border-subtle shadow-soft",
      )}
    >
      {pkg.isFeatured ? (
        <span className="absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-indigo px-3.5 py-1 text-xs font-semibold text-surface shadow-md">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          Most Popular
        </span>
      ) : null}

      <div className="space-y-4 p-6 pb-5">
        <div className="space-y-1.5">
          {pkg.bundleLabel ? (
            <p
              className={cn(
                "text-xs font-semibold uppercase tracking-wide",
                featured ? "text-indigo" : "text-champagne",
              )}
            >
              {pkg.bundleLabel}
            </p>
          ) : null}
          <h3 className="text-2xl font-semibold leading-tight text-charcoal">
            {pkg.name}
          </h3>
          {pkg.tagline ? (
            <p className="text-sm text-muted leading-relaxed">{pkg.tagline}</p>
          ) : null}
        </div>

        <div>
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-bold tracking-tight text-charcoal tabular-nums">
              {formatInr(pkg.priceInr)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">
            One-time payment · {formatValidity(pkg.validityDays)}
          </p>
        </div>

        {showCreditsMeta ? (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-indigo-soft/70 px-3 py-2">
              <p className="text-lg font-bold text-indigo tabular-nums">
                {pkg.consultationCredits}
              </p>
              <p className="text-xs text-muted">1-on-1 expert calls</p>
            </div>
            <div className="rounded-lg bg-champagne-soft px-3 py-2">
              <p className="text-lg font-bold text-champagne tabular-nums">
                {pkg.liveClassQuota}
              </p>
              <p className="text-xs text-muted">Live Q&amp;A sessions</p>
            </div>
          </div>
        ) : null}
      </div>

      <div className="flex-1 space-y-5 border-t border-border-subtle px-6 py-5">
        {coverage ? <CoverageNote coverage={coverage} /> : null}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-charcoal">
            {unlockAll
              ? "All vendor categories unlocked"
              : catNames.length > 0
                ? `${catNames.length} vendor categories unlocked`
                : "Verified supplier access"}
          </p>
          {unlockAll ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-indigo">
              <Unlock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Every supplier, marketing &amp; compliance category
            </p>
          ) : catNames.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {catNames.map((name) => (
                <span
                  key={name}
                  className="rounded-md bg-frame px-2 py-0.5 text-xs font-medium text-charcoal/80"
                >
                  {name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">
              Verified manufacturing supplier access included.
            </p>
          )}
        </div>

        <ul className="space-y-2.5">
          {[
            { label: "Social & web handles", on: socialUnlocked },
            { label: "CSV export of contacts", on: csvUnlocked },
          ].map((item) => (
            <li
              key={item.label}
              className={cn(
                "flex items-center gap-2.5 text-sm",
                item.on ? "text-charcoal" : "text-muted",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
                  item.on
                    ? "bg-success-soft text-success"
                    : "bg-frame text-muted/60",
                )}
              >
                {item.on ? (
                  <Check className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                )}
              </span>
              <span>
                {item.label}
                {item.on ? null : (
                  <span className="ml-1.5 text-xs text-muted/80">
                    (not included)
                  </span>
                )}
              </span>
            </li>
          ))}
          {(pkg.featuresJson ?? []).map((feat, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              <span className="text-charcoal leading-relaxed">{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="p-6 pt-0">{footerAction}</div>
    </div>
  );
}

function describeCoverage(coverage: {
  verifiedVendors: number;
  cities: string[];
}): string {
  const vendors = `${coverage.verifiedVendors} verified supplier${coverage.verifiedVendors === 1 ? "" : "s"}`;
  if (coverage.cities.length === 0) return `Directory today: ${vendors}.`;
  const cityLabel =
    coverage.cities.length <= 3
      ? coverage.cities.join(", ")
      : `${coverage.cities.length} cities`;
  return `Directory today: ${vendors} in ${cityLabel}. New suppliers are added as they are verified.`;
}

function CoverageNote({
  coverage,
}: {
  coverage: { verifiedVendors: number; cities: string[] };
}) {
  return (
    <p className="rounded-lg bg-frame px-3 py-2 text-xs text-muted">
      {describeCoverage(coverage)}
    </p>
  );
}
