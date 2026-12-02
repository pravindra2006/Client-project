import { CheckCircle2 } from "lucide-react";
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
}: {
  pkg: PackageDto;
  footerAction: React.ReactNode;
  showCreditsMeta?: boolean;
}) {
  return (
    <Card
      className={`card-hover-lift flex flex-col ${
        pkg.isFeatured ? "border-indigo ring-1 ring-indigo/25" : ""
      }`}
    >
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{pkg.name}</CardTitle>
          {pkg.isFeatured ? <Badge variant="indigo">Popular</Badge> : null}
        </div>
        {pkg.tagline ? (
          <p className="text-xs text-muted">{pkg.tagline}</p>
        ) : null}
        <p className="pt-2 font-mono text-3xl font-bold text-charcoal">
          {formatInr(pkg.priceInr)}
          <span className="text-xs font-normal text-muted">
            {" "}
            / {pkg.validityDays ? `${pkg.validityDays}d` : "Lifetime"}
          </span>
        </p>
        {showCreditsMeta ? (
          <p className="text-xs text-indigo font-medium">
            {pkg.consultationCredits}x 1-on-1 Advisory &bull;{" "}
            {pkg.liveClassQuota} Live Q&amp;A Sessions
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="flex-1 space-y-2">
        {(pkg.featuresJson ?? []).map((feat, i) => (
          <div key={i} className="flex items-start gap-2 text-xs">
            <CheckCircle2
              className="h-4 w-4 text-indigo shrink-0"
              aria-hidden="true"
            />
            <span>{feat}</span>
          </div>
        ))}
      </CardContent>
      <CardFooter>{footerAction}</CardFooter>
    </Card>
  );
}
