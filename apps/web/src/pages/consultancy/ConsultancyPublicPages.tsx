import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Lock,
  Sparkles,
} from "lucide-react";
import type { PackageDto } from "@devashish/shared";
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
  const [configured, setConfigured] = React.useState(true);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    apiFetch<{ packages: PackageDto[] }, { configured?: boolean }>(
      "/api/packages",
    )
      .then((res) => {
        setPackages(res.data.packages);
        setConfigured(Boolean(res.meta?.configured));
      })
      .catch(() => setConfigured(false))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main>
      <section className="bg-indigo text-surface border-b border-indigo/20">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="champagne">
              <GraduationCap className="h-3.5 w-3.5" />
              Independent Consultancy Vertical
            </Badge>
            <Badge variant="outline" className="border-surface/30 text-surface">
              <Lock className="h-3 w-3" />
              Payment-Gated LMS
            </Badge>
          </div>
          <h1 className="font-serif text-4xl font-semibold leading-tight text-surface sm:text-5xl max-w-3xl">
            Agarbatti Business Setup &amp; Scaling Consultancy
          </h1>
          <p className="max-w-2xl text-base text-surface/85 leading-relaxed">
            Structured 7-module manufacturing curriculum, verified raw material
            supplier directory, and 1-on-1 mentorship unlocked after verified
            Razorpay package enrollment.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <Button asChild variant="primary" size="lg">
              <Link to="/consultancy/packages">
                Compare Packages
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-surface/40 bg-transparent text-surface hover:bg-surface hover:text-indigo"
            >
              <Link to="/consultancy/dashboard">Student Portal</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
        <h2 className="font-serif text-3xl font-semibold">
          Consultancy Packages
        </h2>
        {loading ? (
          <CardSkeletonGrid count={3} />
        ) : !configured || packages.length === 0 ? (
          <EmptyState
            title={
              configured
                ? "No active packages published yet"
                : "Neon PostgreSQL connection pending"
            }
            description="Publish consultancy packages in /admin/consultancy to display live INR pricing."
            action={
              <Button asChild variant="consultancy" size="sm">
                <Link to="/consultancy/packages">View Packages</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {packages.map((pkg) => (
              <Card
                key={pkg.id}
                className={pkg.isFeatured ? "border-indigo shadow-md" : ""}
              >
                <CardContent className="p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-2xl font-semibold">
                      {pkg.name}
                    </h3>
                    {pkg.isFeatured ? (
                      <Badge variant="indigo">Recommended</Badge>
                    ) : null}
                  </div>
                  <p className="font-mono text-2xl font-bold text-indigo">
                    ₹{pkg.priceInr.toLocaleString("en-IN")}
                  </p>
                  <Button asChild variant="consultancy" className="w-full">
                    <Link to="/consultancy/packages">Select {pkg.name}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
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
    apiFetch<{ packages: PackageDto[] }, { configured?: boolean }>(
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
        description: `Agarbatti Consultancy — ${pkg.name}`,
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
          navigate("/consultancy/dashboard?enrolled=1");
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
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <header className="space-y-2 border-b border-border-subtle pb-6">
        <Badge variant="indigo">Dynamic Pricing</Badge>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          Consultancy Packages &amp; Curriculum Access
        </h1>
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
          title={
            configured
              ? "No consultancy packages active"
              : "Neon database connection pending"
          }
          description="Configure packages, INR pricing, and module mappings in /admin/consultancy."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {packages.map((pkg) => (
            <Card
              key={pkg.id}
              className={
                pkg.isFeatured
                  ? "flex flex-col border-indigo shadow-md"
                  : "flex flex-col"
              }
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{pkg.name}</CardTitle>
                  {pkg.isFeatured ? (
                    <Badge variant="indigo">Popular</Badge>
                  ) : null}
                </div>
                {pkg.tagline ? (
                  <CardDescription>{pkg.tagline}</CardDescription>
                ) : null}
              </CardHeader>
              <CardContent className="flex-1 space-y-4">
                <p className="font-mono text-3xl font-bold text-indigo">
                  ₹{pkg.priceInr.toLocaleString("en-IN")}
                </p>
                <div className="rounded-md bg-champagne-soft/60 p-3 text-xs space-y-1">
                  <p>
                    <strong>Modules:</strong> {pkg.moduleIds?.length ?? 0}
                  </p>
                  <p>
                    <strong>Live Classes:</strong> {pkg.liveClassQuota}
                  </p>
                  <p>
                    <strong>1-on-1 Credits:</strong> {pkg.consultationCredits}
                  </p>
                </div>
                {Array.isArray(pkg.featuresJson) ? (
                  <ul className="space-y-2 text-sm">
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
                  variant="consultancy"
                  className="w-full"
                  isLoading={busyPkgId === pkg.id}
                  onClick={() => handleEnroll(pkg)}
                >
                  <CreditCard className="h-4 w-4" />
                  {session?.user
                    ? "Enroll & Pay Securely"
                    : `Register for ${pkg.name}`}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
