import * as React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, CreditCard, Sparkles } from "lucide-react";
import type { PackageDto } from "@devashish/shared";
import { fetchPackagesDirectory } from "@/api/packages";
import {
  createPaymentOrder,
  verifyPaymentOrder,
  type VerifyPaymentInput,
} from "@/api/payments";
import { PackagePlanCard } from "@/components/consultancy";
import {
  Alert,
  Button,
  CardSkeletonGrid,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { authClient } from "@/lib/auth";
import { formatInr, getCssVar, getFriendlyErrorMessage } from "@/lib/utils";
import { loadRazorpayScript } from "./razorpay-sdk";

export function ConsultancyPackagesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightedSlug = searchParams.get("plan") ?? "";
  const { data: session } = authClient.useSession();
  const [busyPkgId, setBusyPkgId] = React.useState<string | null>(null);
  const [payError, setPayError] = React.useState<string | null>(null);

  const { data, loading, error } = useAsyncData(
    () => fetchPackagesDirectory(),
    [],
  );

  const packages = data?.data.packages ?? [];
  const cfg = data?.data.consultancyConfig ?? {};
  const configured = Boolean(data?.meta?.configured) && !error;

  async function handleEnroll(pkg: PackageDto) {
    if (!session?.user) {
      navigate(
        `/consultancy/register?next=${encodeURIComponent(`/consultancy/packages?plan=${pkg.slug}`)}`,
      );
      return;
    }

    setBusyPkgId(pkg.id);
    setPayError(null);
    try {
      const order = await createPaymentOrder(pkg.id);

      const ok = await loadRazorpayScript();
      if (!ok || !window.Razorpay) {
        setPayError(
          "Unable to open the payment window. Please check your connection and try again.",
        );
        setBusyPkgId(null);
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
        handler: async (resp: VerifyPaymentInput) => {
          try {
            await verifyPaymentOrder(resp);
            navigate("/consultancy/dashboard/suppliers?subscribed=1");
          } catch (err) {
            setPayError(
              getFriendlyErrorMessage(
                err,
                "We couldn't confirm your payment automatically. Please contact support with your order receipt.",
              ),
            );
          } finally {
            setBusyPkgId(null);
          }
        },
        modal: {
          ondismiss: () => setBusyPkgId(null),
        },
        theme: { color: getCssVar("--consultancy-indigo", "#1e3a5f") },
      });

      rzp.open();
    } catch (err) {
      setPayError(
        getFriendlyErrorMessage(
          err,
          "Unable to start checkout right now. Please try again shortly.",
        ),
      );
      setBusyPkgId(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <PageHeader
        eyebrow={cfg.packagesPageEyebrow ?? "3 Complete Business Bundles"}
        title={cfg.packagesPageHeading ?? "Choose Your Bundle & Access Level"}
        description={
          cfg.packagesPageSubheading ??
          "Start with a complete zero-to-end Agarbatti supplier bundle, or step up for D2C branding agencies, social handles, CSV downloads, and 1-on-1 advisory."
        }
        tone="indigo"
        className="border-b border-border-subtle pb-6"
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/consultancy">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Consultancy
            </Link>
          </Button>
        }
      />

      {session?.user ? (
        <Alert variant="success">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Signed in as{" "}
                <strong>{session.user.name || session.user.email}</strong>.
                Select a bundle below for instant portal activation.
              </span>
            </span>
            <Link
              to="/consultancy/dashboard"
              className="text-xs font-semibold underline"
            >
              Open Subscriber Portal
            </Link>
          </div>
        </Alert>
      ) : null}

      {payError ? <Alert variant="error">{payError}</Alert> : null}

      {loading ? (
        <CardSkeletonGrid count={3} />
      ) : !configured || packages.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
          title="Membership bundles coming soon"
          description="Subscription pricing will be available shortly. Contact our desk for details."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {packages.map((pkg) => (
            <PackagePlanCard
              key={pkg.id}
              pkg={pkg}
              showCreditsMeta
              highlighted={highlightedSlug === pkg.slug}
              footerAction={
                <Button
                  variant={pkg.isFeatured ? "consultancy" : "primary"}
                  className="w-full min-h-[44px]"
                  isLoading={busyPkgId === pkg.id}
                  onClick={() => handleEnroll(pkg)}
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  {session?.user
                    ? `Unlock Now — ${formatInr(pkg.priceInr)}`
                    : `Create Account & Pay ${formatInr(pkg.priceInr)}`}
                </Button>
              }
            />
          ))}
        </div>
      )}
    </main>
  );
}
