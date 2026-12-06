import { CheckCircle2, Lock, Sparkles, Unlock } from "lucide-react";
import type { PackageDto } from "@devashish/shared";
import {
  Badge,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { formatInr } from "@/lib/utils";

export function PackagePlanCard({
  pkg,
  footerAction,
  showCreditsMeta = false,
  highlighted = false,
}: {
  pkg: PackageDto;
  footerAction: React.ReactNode;
  showCreditsMeta?: boolean;
  highlighted?: boolean;
}) {
  const catNames = pkg.includedCategoryNames ?? [];
  const unlockAll = pkg.unlockAllCategories === true;
  const socialUnlocked = pkg.includeMarketingSocial !== false;
  const csvUnlocked = pkg.allowCsvExport !== false;

  return (
    <Card
      className={`card-hover-lift flex flex-col bg-surface ${
        pkg.isFeatured || highlighted
          ? "border-indigo ring-2 ring-indigo/25 shadow-sm"
          : "border-border-subtle"
      }`}
    >
      <CardHeader className="space-y-2 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {pkg.bundleLabel ? (
            <Badge variant={pkg.isFeatured ? "indigo" : "champagne"}>
              {pkg.bundleLabel}
            </Badge>
          ) : (
            <span />
          )}
          {pkg.isFeatured ? (
            <Badge variant="indigo">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Most Popular
            </Badge>
          ) : null}
        </div>

        <CardTitle className="text-xl">{pkg.name}</CardTitle>

        {pkg.tagline ? (
          <p className="text-xs text-muted leading-relaxed">{pkg.tagline}</p>
        ) : null}

        <div className="pt-2 flex items-baseline gap-1.5">
          <span className="font-mono text-3xl font-bold text-charcoal">
            {formatInr(pkg.priceInr)}
          </span>
          <span className="text-xs text-muted">
            / {pkg.validityDays ? `${pkg.validityDays} days` : "Lifetime"}
          </span>
        </div>

        {showCreditsMeta ? (
          <p className="text-xs text-indigo font-medium">
            {pkg.consultationCredits}x 1-on-1 Calls &bull; {pkg.liveClassQuota}{" "}
            Live Sessions
          </p>
        ) : null}
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        {/* Included Vendor Categories Scope */}
        <div className="rounded-md border border-border-subtle bg-ivory p-3 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal">
            Unlocked Vendor Categories (
            {unlockAll ? "100% All Categories" : `${catNames.length} Included`})
          </p>
          {unlockAll ? (
            <p className="text-xs font-medium text-indigo flex items-center gap-1.5">
              <Unlock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Every supplier, marketing &amp; compliance category unlocked
            </p>
          ) : catNames.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {catNames.map((name) => (
                <Badge key={name} variant="outline" className="text-[11px]">
                  {name}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">
              Verified manufacturing supplier access included.
            </p>
          )}

          <div className="pt-1.5 border-t border-border-subtle/70 flex flex-wrap gap-3 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 ${
                socialUnlocked ? "text-success font-medium" : "text-muted"
              }`}
            >
              {socialUnlocked ? (
                <Unlock className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Lock className="h-3 w-3" aria-hidden="true" />
              )}
              Social &amp; Web Handles
            </span>
            <span
              className={`inline-flex items-center gap-1 ${
                csvUnlocked ? "text-success font-medium" : "text-muted"
              }`}
            >
              {csvUnlocked ? (
                <Unlock className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Lock className="h-3 w-3" aria-hidden="true" />
              )}
              CSV Export
            </span>
          </div>
        </div>

        {/* Highlights */}
        <div className="space-y-2">
          {(pkg.featuresJson ?? []).map((feat, i) => (
            <div key={i} className="flex items-start gap-2 text-xs">
              <CheckCircle2
                className="h-4 w-4 text-indigo shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span className="text-charcoal leading-relaxed">{feat}</span>
            </div>
          ))}
        </div>
      </CardContent>

      <CardFooter className="pt-2">{footerAction}</CardFooter>
    </Card>
  );
}
