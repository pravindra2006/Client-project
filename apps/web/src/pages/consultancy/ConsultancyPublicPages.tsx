import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, CreditCard, Lock, Sparkles } from "lucide-react";
import type {
  ConsultancyConfigSettings,
  PackageDto,
  VendorTeaserDto,
} from "@devashish/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardSkeletonGrid,
  CardTitle,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface PackagesDirectoryResponse {
  packages: PackageDto[];
  consultancyConfig?: ConsultancyConfigSettings;
  directoryPreview?: {
    totalVendors: number;
    cities: string[];
    categories: string[];
    teasers: VendorTeaserDto[];
  };
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function ConsultancyLandingPage() {
  const [packages, setPackages] = React.useState<PackageDto[]>([]);
  const [cfg, setCfg] = React.useState<ConsultancyConfigSettings>({});
  const [cities, setCities] = React.useState<string[]>([]);
  const [teasers, setTeasers] = React.useState<VendorTeaserDto[]>([]);
  const [selectedCity, setSelectedCity] = React.useState<string>("");
  const [configured, setConfigured] = React.useState(true);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    apiFetch<PackagesDirectoryResponse, { configured?: boolean }>(
      "/api/packages",
    )
      .then((res) => {
        setPackages(res.data.packages);
        setCfg(res.data.consultancyConfig ?? {});
        const dp = res.data.directoryPreview;
        if (dp) {
          setCities(dp.cities);
          setTeasers(dp.teasers);
        }
        setConfigured(Boolean(res.meta?.configured));
      })
      .catch(() => setConfigured(false))
      .finally(() => setLoading(false));
  }, []);

  const rowLimit = Math.max(1, Math.min(20, cfg.previewRowLimit ?? 6));
  const visibleSamples = (
    selectedCity ? teasers.filter((t) => t.city === selectedCity) : teasers
  ).slice(0, rowLimit);

  const benefits =
    cfg.benefitsList && cfg.benefitsList.length > 0
      ? cfg.benefitsList
      : [
          "Direct phone & WhatsApp links per city",
          "Verified Instagram & YouTube marketing handles",
          "Bamboo sticks, charcoal, premix & box printers",
          "CSV export & 1-on-1 sourcing support",
        ];

  return (
    <main className="pb-14">
      <section className="border-b border-indigo/20 bg-indigo text-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne-soft">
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
                    <ArrowRight className="h-4 w-4" />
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
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne-soft">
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo">
              {cfg.ledgerEyebrow ?? "Sample Directory Ledger"}
            </p>
            <h2 className="font-serif text-3xl font-semibold text-charcoal mt-1">
              {cfg.ledgerHeading ?? "City Coverage Preview"}
            </h2>
          </div>
          {cities.length > 0 ? (
            <select
              aria-label="Filter preview by city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="h-10 rounded-md border border-border-strong bg-surface px-3 text-sm text-charcoal sm:w-52"
            >
              <option value="">
                {cfg.cityFilterAllLabel ?? "All Cities"} ({cities.length})
              </option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="w-full overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>City</TableHead>
                <TableHead>Supply Category</TableHead>
                <TableHead className="hidden md:table-cell">
                  Specialty
                </TableHead>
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
                      <Lock className="h-3.5 w-3.5 text-champagne shrink-0" />
                      {t.lockedPhonePreview} &bull;{" "}
                      {cfg.lockedContactLabel ?? "Members Only"}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section
        id="plans"
        className="border-t border-border-subtle bg-surface py-14"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
              {cfg.plansEyebrow ?? "Membership Tiers"}
            </p>
            <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
              {cfg.plansHeading ?? "Choose Your Directory Subscription"}
            </h2>
          </div>

          {loading ? (
            <CardSkeletonGrid count={3} />
          ) : !configured || packages.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              title="Subscription plans pending"
              description="Plans will appear once published in /admin/consultancy."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {packages.map((pkg) => (
                <Card
                  key={pkg.id}
                  className={
                    pkg.isFeatured
                      ? "card-hover-lift flex flex-col border-2 border-indigo"
                      : "card-hover-lift flex flex-col"
                  }
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle>{pkg.name}</CardTitle>
                      {pkg.isFeatured ? (
                        <Badge variant="indigo">Recommended</Badge>
                      ) : null}
                    </div>
                    {pkg.tagline ? (
                      <CardDescription>{pkg.tagline}</CardDescription>
                    ) : null}
                  </CardHeader>
                  <CardContent className="flex-1 space-y-5">
                    <div className="flex items-baseline gap-2 border-b border-border-subtle pb-4">
                      <span className="font-mono text-3xl font-bold text-indigo">
                        ₹{pkg.priceInr.toLocaleString("en-IN")}
                      </span>
                      {pkg.validityDays ? (
                        <span className="text-xs text-muted">
                          / {pkg.validityDays} days
                        </span>
                      ) : null}
                    </div>
                    <ul className="space-y-2.5 text-sm text-charcoal">
                      {(pkg.featuresJson ?? []).map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="h-4 w-4 text-indigo shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter className="pt-2">
                    <Button
                      asChild
                      variant={pkg.isFeatured ? "consultancy" : "outline"}
                      className="w-full"
                    >
                      <Link to="/consultancy/packages">Select {pkg.name}</Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export function ConsultancyPackagesPage() {
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [packages, setPackages] = React.useState<PackageDto[]>([]);
  const [cfg, setCfg] = React.useState<ConsultancyConfigSettings>({});
  const [configured, setConfigured] = React.useState(true);
  const [loading, setLoading] = React.useState(true);
  const [busyPkgId, setBusyPkgId] = React.useState<string | null>(null);
  const [payError, setPayError] = React.useState<string | null>(null);

  React.useEffect(() => {
    apiFetch<PackagesDirectoryResponse, { configured?: boolean }>(
      "/api/packages",
    )
      .then((res) => {
        setPackages(res.data.packages);
        setCfg(res.data.consultancyConfig ?? {});
        setConfigured(Boolean(res.meta?.configured));
      })
      .catch(() => setConfigured(false))
      .finally(() => setLoading(false));
  }, []);

  async function handleEnroll(pkg: PackageDto) {
    if (!session?.user) {
      navigate("/consultancy/register?next=/consultancy/packages");
      return;
    }

    setBusyPkgId(pkg.id);
    setPayError(null);
    try {
      const { data: order } = await apiFetch<{
        orderId: string;
        amountPaise: number;
        currency: string;
        keyId: string;
      }>("/api/payments/create-order", {
        method: "POST",
        body: JSON.stringify({ packageId: pkg.id }),
      });

      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        setPayError("Unable to load Razorpay Checkout SDK.");
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: "Devashish Perfumery House",
        description: `Vendor Directory — ${pkg.name}`,
        order_id: order.orderId,
        prefill: {
          name: session.user.name,
          email: session.user.email,
        },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          await apiFetch("/api/payments/verify", {
            method: "POST",
            body: JSON.stringify(resp),
          });
          navigate("/consultancy/dashboard/suppliers?subscribed=1");
        },
        theme: { color: "#1E3A5F" },
      });

      rzp.open();
    } catch (err) {
      setPayError(
        err instanceof Error ? err.message : "Payment initialization failed.",
      );
    } finally {
      setBusyPkgId(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <header className="max-w-2xl space-y-2 border-b border-border-subtle pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo">
          {cfg.packagesPageEyebrow ?? "Membership Plans"}
        </p>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          {cfg.packagesPageHeading ?? "Subscribe to Unlock City Vendors"}
        </h1>
        <p className="text-sm text-muted">
          {cfg.packagesPageSubheading ??
            "Instant directory unlock across 10+ cities upon payment verification."}
        </p>
      </header>

      {payError ? (
        <div
          role="alert"
          className="rounded-md border border-locked/30 bg-locked-soft px-4 py-3 text-xs font-medium text-locked"
        >
          {payError}
        </div>
      ) : null}

      {loading ? (
        <CardSkeletonGrid count={3} />
      ) : !configured || packages.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="No subscription plans published yet"
          description="Publish plans in /admin/consultancy to display pricing."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {packages.map((pkg) => (
            <Card
              key={pkg.id}
              className={
                pkg.isFeatured
                  ? "card-hover-lift flex flex-col border-2 border-indigo"
                  : "card-hover-lift flex flex-col"
              }
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>{pkg.name}</CardTitle>
                  {pkg.isFeatured ? (
                    <Badge variant="indigo">Popular</Badge>
                  ) : null}
                </div>
                {pkg.tagline ? (
                  <CardDescription>{pkg.tagline}</CardDescription>
                ) : null}
              </CardHeader>
              <CardContent className="flex-1 space-y-5">
                <div className="flex items-baseline gap-2 border-b border-border-subtle pb-4">
                  <p className="font-mono text-3xl font-bold text-indigo">
                    ₹{pkg.priceInr.toLocaleString("en-IN")}
                  </p>
                  {pkg.validityDays ? (
                    <span className="text-xs text-muted">
                      / {pkg.validityDays} days
                    </span>
                  ) : null}
                </div>
                {Array.isArray(pkg.featuresJson) ? (
                  <ul className="space-y-2.5 text-sm">
                    {pkg.featuresJson.map((f, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-indigo shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </CardContent>
              <CardFooter className="border-t border-border-subtle pt-4">
                <Button
                  variant={pkg.isFeatured ? "consultancy" : "primary"}
                  className="w-full"
                  isLoading={busyPkgId === pkg.id}
                  onClick={() => handleEnroll(pkg)}
                >
                  <CreditCard className="h-4 w-4" />
                  {session?.user
                    ? `Subscribe — ₹${pkg.priceInr.toLocaleString("en-IN")}`
                    : `Create Account & Pay`}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
