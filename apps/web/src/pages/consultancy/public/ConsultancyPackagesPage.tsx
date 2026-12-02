import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, CreditCard, Sparkles } from "lucide-react";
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
      navigate("/consultancy/register?next=/consultancy/packages");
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
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <PageHeader
        eyebrow={cfg.packagesPageEyebrow ?? "Membership Plans"}
        title={cfg.packagesPageHeading ?? "Subscribe to Unlock City Vendors"}
        description={
          cfg.packagesPageSubheading ??
          "Instant directory unlock across 10+ cities upon payment verification."
        }
        tone="indigo"
        className="border-b border-border-subtle pb-6"
      />

      {session?.user ? (
        <Alert variant="success">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Signed in as{" "}
                <strong>{session.user.name || session.user.email}</strong> (
                {session.user.email}). Choose a plan below to unlock the vendor
                directory.
              </span>
            </span>
            <Link
              to="/consultancy/dashboard"
              className="text-xs font-semibold underline"
            >
              Open Partner Portal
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
          title="Membership plans coming soon"
          description="Subscription pricing will be available shortly. Contact our desk for details."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {packages.map((pkg) => (
            <PackagePlanCard
              key={pkg.id}
              pkg={pkg}
              showCreditsMeta
              footerAction={
                <Button
                  variant={pkg.isFeatured ? "consultancy" : "primary"}
                  className="w-full"
                  isLoading={busyPkgId === pkg.id}
                  onClick={() => handleEnroll(pkg)}
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  {session?.user
                    ? `Subscribe — ${formatInr(pkg.priceInr)}`
                    : "Create Account & Pay"}
                </Button>
              }
            />
          ))}
        </div>
      )}
    </main>
  );
}
