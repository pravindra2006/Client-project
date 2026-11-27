import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  AtSign,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Phone,
  Sparkles,
  Users,
} from "lucide-react";
import type { PackageDto, VendorTeaserDto } from "@devashish/shared";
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

  const visibleSamples = (
    selectedCity ? teasers.filter((t) => t.city === selectedCity) : teasers
  ).slice(0, 3);

  return (
    <main className="pb-12">
      {/* Clean Hero */}
      <section className="bg-indigo text-surface border-b border-indigo/20">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <Badge variant="champagne">
                <Users className="h-3.5 w-3.5" />
                Verified Supplier Network
              </Badge>
              <h1 className="font-serif text-4xl font-semibold leading-tight text-surface sm:text-5xl">
                Find Trusted Suppliers for Every City &amp; Start Easily
              </h1>
              <p className="max-w-xl text-base text-surface/85 leading-relaxed">
                Get instant access to verified contacts for{" "}
                <strong>Perfumes</strong>, <strong>Bamboo Sticks</strong>,{" "}
                <strong>Premix</strong>, <strong>Boxes &amp; Pouches</strong>,{" "}
                <strong>Machines</strong>, and{" "}
                <strong>Social Media Marketing Handles</strong> in one clean
                portal.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button asChild variant="primary" size="lg">
                  <a href="#plans">
                    See Plans (Starts ₹1,999)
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
                    Already Subscribed? Open Portal
                  </Link>
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-surface/15 bg-surface/10 p-7 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-champagne-soft">
                  Included Inside Your Subscription
                </p>
                <ul className="space-y-3 text-sm text-surface/95">
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 text-champagne-soft shrink-0" />
                    Direct Phone &amp; WhatsApp of {cities.length || 10}+ Cities
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 text-champagne-soft shrink-0" />
                    Instagram &amp; YouTube Marketing Handles
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 text-champagne-soft shrink-0" />
                    Bamboo Sticks, Charcoal, Boxes &amp; Machine Dealers
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 text-champagne-soft shrink-0" />
                    1-on-1 Call Support with Devashish Perfumery
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Easy 3-Step Flow */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              step: "Step 1",
              title: "Pick Your Plan",
              desc: "Choose 90-day city access or full 1-year All-India directory pass.",
            },
            {
              step: "Step 2",
              title: "Pay Safely Online",
              desc: "Pay in seconds via UPI, Card, or Netbanking through Razorpay.",
            },
            {
              step: "Step 3",
              title: "Call & Connect Directly",
              desc: "Filter any city, tap WhatsApp/Instagram handles, and order factory-direct.",
            },
          ].map((item) => (
            <Card key={item.step} className="card-hover-lift bg-surface">
              <CardContent className="p-6 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo">
                  {item.step}
                </span>
                <h2 className="font-serif text-xl font-semibold text-charcoal">
                  {item.title}
                </h2>
                <p className="text-sm text-muted leading-relaxed">
                  {item.desc}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Calm Sample Preview with Single Clean City Selector */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-3xl font-semibold text-charcoal">
              Preview Vendor Cards
            </h2>
            <p className="text-sm text-muted">
              Contacts &amp; Instagram handles unlock right after your
              subscription.
            </p>
          </div>
          {cities.length > 0 ? (
            <select
              aria-label="Filter preview by city"
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="h-10 rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-charcoal sm:w-56"
            >
              <option value="">All Cities ({cities.length})</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {visibleSamples.map((t) => (
            <Card key={t.id} className="card-hover-lift bg-surface">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <Badge variant="indigo">
                    <MapPin className="h-3 w-3" />
                    {t.city}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-champagne">
                    <Lock className="h-3 w-3" />
                    Members Only
                  </span>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted">
                    {t.category}
                  </p>
                  <p className="text-sm font-medium text-charcoal leading-snug">
                    {t.specialtySummary}
                  </p>
                </div>
                <div className="rounded-lg bg-ivory p-3 space-y-1 text-xs text-muted">
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-indigo" />
                    {t.lockedPhonePreview}
                  </p>
                  <p className="flex items-center gap-2">
                    <AtSign className="h-3.5 w-3.5 text-champagne" />
                    {t.lockedSocialPreview}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Clean Plans Grid */}
      <section
        id="plans"
        className="border-t border-border-subtle bg-surface py-14"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-champagne">
              Simple Subscription Plans
            </p>
            <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
              Choose Your Plan &amp; Start Today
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
                      ? "card-hover-lift flex flex-col border-2 border-indigo shadow-md"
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
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-bold text-indigo">
                        ₹{pkg.priceInr.toLocaleString("en-IN")}
                      </span>
                      {pkg.validityDays ? (
                        <span className="text-xs text-muted">
                          for {pkg.validityDays} days
                        </span>
                      ) : null}
                    </div>
                    <ul className="space-y-2.5 text-sm text-charcoal">
                      {(pkg.featuresJson ?? []).map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 text-indigo shrink-0 mt-0.5" />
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
                      <Link to="/consultancy/packages">
                        Start with {pkg.name}
                      </Link>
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
      <header className="text-center max-w-2xl mx-auto space-y-2 pb-4">
        <Badge variant="indigo">Instant Access After Payment</Badge>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          Subscription Plans
        </h1>
        <p className="text-sm text-muted">
          Choose a plan below to unlock city-wise supplier phone numbers,
          WhatsApp contacts, and official Instagram/YouTube handles.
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
                  ? "card-hover-lift flex flex-col border-2 border-indigo shadow-md"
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
                <div className="flex items-baseline gap-2">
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
                        <CheckCircle2 className="h-4 w-4 text-indigo shrink-0 mt-0.5" />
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
