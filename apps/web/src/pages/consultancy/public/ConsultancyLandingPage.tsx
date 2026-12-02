import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Lock, Sparkles } from "lucide-react";
import { fetchPackagesDirectory } from "@/api/packages";
import { PackagePlanCard } from "@/components/consultancy";
import {
  Button,
  CardSkeletonGrid,
  EmptyState,
  SectionHeader,
  SelectField,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";

const DEFAULT_BENEFITS = [
  "Direct phone & WhatsApp links per city",
  "Verified Instagram & YouTube marketing handles",
  "Bamboo sticks, charcoal, premix & box printers",
  "CSV export & 1-on-1 sourcing support",
];

export function ConsultancyLandingPage() {
  const [selectedCity, setSelectedCity] = React.useState("");

  const { data, loading, error } = useAsyncData(
    () => fetchPackagesDirectory(),
    [],
  );

  const packages = data?.data.packages ?? [];
  const cfg = data?.data.consultancyConfig ?? {};
  const cities = data?.data.directoryPreview?.cities ?? [];
  const teasers = data?.data.directoryPreview?.teasers ?? [];
  const configured = Boolean(data?.meta?.configured) && !error;

  const rowLimit = Math.max(1, Math.min(20, cfg.previewRowLimit ?? 6));
  const visibleSamples = (
    selectedCity ? teasers.filter((t) => t.city === selectedCity) : teasers
  ).slice(0, rowLimit);

  const benefits =
    cfg.benefitsList && cfg.benefitsList.length > 0
      ? cfg.benefitsList
      : DEFAULT_BENEFITS;

  return (
    <main className="pb-14">
      <section className="border-b border-indigo/20 bg-indigo text-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="eyebrow-label text-champagne-soft">
                {cfg.heroEyebrow ?? "B2B Trade Network • All-India Coverage"}
              </p>
              <h1 className="font-serif text-4xl font-semibold leading-tight text-surface sm:text-5xl">
                {cfg.heroHeadline ??
                  "Direct Supplier Contacts & Business Directory by City"}
              </h1>
              <p className="max-w-xl text-base text-surface/85 leading-relaxed">
                {cfg.heroSubheadline ??
                  "Subscribe to unlock verified manufacturers and dealers across major hubs — Perfume & Attar suppliers, bamboo sticks, premix, packaging printers, machinery, and brand marketing agencies."}
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Button asChild variant="primary" size="lg">
                  <a href="#plans">
                    {cfg.heroPrimaryCtaLabel ?? "View Membership Plans"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-indigo"
                >
                  <Link to="/consultancy/dashboard/suppliers">
                    {cfg.heroSecondaryCtaLabel ?? "Subscriber Login"}
                  </Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-surface/20 pt-6 lg:pt-0 lg:pl-8 space-y-4">
              <p className="eyebrow-label text-champagne-soft">
                {cfg.benefitsHeading ?? "Included With Active Membership"}
              </p>
              <ul className="divide-y divide-surface/15 text-sm text-surface/90">
                {benefits.map((line, i) => (
                  <li key={i} className="py-2.5">
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">
        <SectionHeader
          eyebrow={cfg.ledgerEyebrow ?? "Sample Directory Ledger"}
          title={cfg.ledgerHeading ?? "City Coverage Preview"}
          tone="indigo"
          className="border-b border-border-subtle pb-4"
          actions={
            cities.length > 0 ? (
              <SelectField
                ariaLabel="Filter preview by city"
                value={selectedCity}
                onValueChange={setSelectedCity}
                className="sm:w-52"
                options={[
                  {
                    value: "",
                    label: `${cfg.cityFilterAllLabel ?? "All Cities"} (${cities.length})`,
                  },
                  ...cities.map((c) => ({ value: c, label: c })),
                ]}
              />
            ) : null
          }
        />

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>City</TableHead>
              <TableHead>Supply Category</TableHead>
              <TableHead className="hidden md:table-cell">Specialty</TableHead>
              <TableHead>Direct Phone / Social</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleSamples.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-semibold text-charcoal whitespace-nowrap">
                  {t.city}
                </TableCell>
                <TableCell>{t.category}</TableCell>
                <TableCell className="hidden md:table-cell text-muted">
                  {t.specialtySummary}
                </TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted whitespace-nowrap">
                    <Lock
                      className="h-3.5 w-3.5 text-champagne shrink-0"
                      aria-hidden="true"
                    />
                    {t.lockedPhonePreview} &bull;{" "}
                    {cfg.lockedContactLabel ?? "Members Only"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section
        id="plans"
        className="border-t border-border-subtle bg-surface py-14"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <SectionHeader
            eyebrow={cfg.plansEyebrow ?? "Membership Tiers"}
            title={cfg.plansHeading ?? "Choose Your Directory Subscription"}
          />

          {loading ? (
            <CardSkeletonGrid count={3} />
          ) : !configured || packages.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
              title="Membership plans coming soon"
              description="Subscription plans will be available shortly. Contact our desk for details."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {packages.map((pkg) => (
                <PackagePlanCard
                  key={pkg.id}
                  pkg={pkg}
                  footerAction={
                    <Button
                      asChild
                      variant={pkg.isFeatured ? "consultancy" : "outline"}
                      className="w-full"
                    >
                      <Link to="/consultancy/packages">Select {pkg.name}</Link>
                    </Button>
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
