import * as React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CreditCard, Sparkles, TicketPercent } from "lucide-react";
import type { PackageDto } from "@devashish/shared";
import { fetchPackagesDirectory } from "@/api/packages";
import {
  createPaymentOrder,
  quoteCoupon,
  verifyPaymentOrder,
  type VerifyPaymentInput,
} from "@/api/payments";
import { PackagePlanCard } from "@/components/consultancy";
import {
  Alert,
  Button,
  CardSkeletonGrid,
  EmptyState,
  Input,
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
  const [couponInput, setCouponInput] = React.useState(
    (searchParams.get("coupon") ?? "").toUpperCase(),
  );
  const [appliedCoupon, setAppliedCoupon] = React.useState<string | null>(null);
  /** packageId -> final price in paise with the applied coupon (absent = not applicable). */
  const [couponPrices, setCouponPrices] = React.useState<
    Record<string, number>
  >({});
  const [couponMsg, setCouponMsg] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [couponBusy, setCouponBusy] = React.useState(false);

  const { data, loading, error } = useAsyncData(
    () => fetchPackagesDirectory(),
    [],
  );

  const packages = data?.data.packages ?? [];
  const preview = data?.data.directoryPreview;
  const coverage = preview
    ? { verifiedVendors: preview.totalVendors, cities: preview.cities }
    : null;
  const cfg = data?.data.consultancyConfig ?? {};
  const configured = Boolean(data?.meta?.configured) && !error;

  async function applyCoupon(code: string) {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    if (!session?.user) {
      setCouponMsg({
        tone: "error",
        text: "Please sign in first to apply your coupon.",
      });
      return;
    }
    setCouponBusy(true);
    setCouponMsg(null);
    const results = await Promise.allSettled(
      packages.map((pkg) => quoteCoupon(pkg.id, trimmed)),
    );
    const prices: Record<string, number> = {};
    let firstError: string | null = null;
    results.forEach((r, i) => {
      const pkg = packages[i];
      if (!pkg) return;
      if (r.status === "fulfilled") prices[pkg.id] = r.value.finalPaise;
      else
        firstError ??= getFriendlyErrorMessage(
          r.reason,
          "This coupon code is not valid.",
        );
    });
    setCouponBusy(false);
    if (Object.keys(prices).length === 0) {
      setAppliedCoupon(null);
      setCouponPrices({});
      setCouponMsg({
        tone: "error",
        text: firstError ?? "This coupon code is not valid.",
      });
      return;
    }
    setAppliedCoupon(trimmed);
    setCouponPrices(prices);
    setCouponMsg({
      tone: "success",
      text: `Coupon ${trimmed} applied — discounted prices are shown below.`,
    });
  }

  function clearCoupon() {
    setAppliedCoupon(null);
    setCouponPrices({});
    setCouponMsg(null);
    setCouponInput("");
  }

  // Auto-apply a coupon arriving via ?coupon= (e.g. from the coupon email).
  const autoAppliedRef = React.useRef(false);
  React.useEffect(() => {
    if (
      autoAppliedRef.current ||
      !couponInput ||
      !session?.user ||
      packages.length === 0
    ) {
      return;
    }
    autoAppliedRef.current = true;
    void applyCoupon(couponInput);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user, packages.length]);

  async function handleEnroll(pkg: PackageDto) {
    if (!session?.user) {
      const couponQs = couponInput
        ? `&coupon=${encodeURIComponent(couponInput)}`
        : "";
      navigate(
        `/consultancy/register?next=${encodeURIComponent(`/consultancy/packages?plan=${pkg.slug}${couponQs}`)}`,
      );
      return;
    }

    setBusyPkgId(pkg.id);
    setPayError(null);
    try {
      const couponForPkg =
        appliedCoupon && couponPrices[pkg.id] !== undefined
          ? appliedCoupon
          : undefined;
      const order = await createPaymentOrder(pkg.id, couponForPkg);

      if (order.free) {
        navigate("/consultancy/dashboard/suppliers?subscribed=1");
        return;
      }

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
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 space-y-10">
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

      {configured && packages.length > 0 ? (
        <form
          className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface p-4 sm:flex-row sm:items-center"
          onSubmit={(e) => {
            e.preventDefault();
            void applyCoupon(couponInput);
          }}
        >
          <label
            htmlFor="coupon-code"
            className="inline-flex items-center gap-2 text-sm font-semibold text-charcoal"
          >
            <TicketPercent className="h-4 w-4" aria-hidden="true" />
            Have a coupon?
          </label>
          <Input
            id="coupon-code"
            value={couponInput}
            placeholder="Enter coupon code"
            className="sm:max-w-xs font-mono uppercase"
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            disabled={Boolean(appliedCoupon)}
          />
          {appliedCoupon ? (
            <Button type="button" variant="outline" onClick={clearCoupon}>
              Remove
            </Button>
          ) : (
            <Button
              type="submit"
              variant="outline"
              isLoading={couponBusy}
              disabled={!couponInput.trim()}
            >
              Apply
            </Button>
          )}
          {couponMsg ? (
            <p
              role="status"
              className={
                couponMsg.tone === "success"
                  ? "text-sm font-medium text-success"
                  : "text-sm font-medium text-locked"
              }
            >
              {couponMsg.text}
            </p>
          ) : null}
        </form>
      ) : null}

      {loading ? (
        <CardSkeletonGrid count={3} />
      ) : !configured || packages.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
          title="Membership bundles coming soon"
          description="Subscription pricing will be available shortly. Contact our desk for details."
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 pt-2 md:grid-cols-3 md:gap-6 md:items-stretch">
          {packages.map((pkg) => {
            const discountedPaise = couponPrices[pkg.id];
            const hasDiscount = discountedPaise !== undefined;
            const priceLabel = hasDiscount
              ? discountedPaise === 0
                ? "Free"
                : formatInr(discountedPaise / 100)
              : formatInr(pkg.priceInr);
            return (
              <PackagePlanCard
                key={pkg.id}
                pkg={pkg}
                coverage={coverage}
                showCreditsMeta
                highlighted={highlightedSlug === pkg.slug}
                footerAction={
                  <Button
                    variant={pkg.isFeatured ? "consultancy" : "primary"}
                    size="lg"
                    className="w-full"
                    isLoading={busyPkgId === pkg.id}
                    onClick={() => handleEnroll(pkg)}
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    {session?.user
                      ? hasDiscount && discountedPaise === 0
                        ? "Unlock Free with Coupon"
                        : `Unlock Now — ${priceLabel}`
                      : `Create Account & Pay ${priceLabel}`}
                    {hasDiscount ? (
                      <span className="ml-1 text-xs line-through opacity-70">
                        {formatInr(pkg.priceInr)}
                      </span>
                    ) : null}
                  </Button>
                }
              />
            );
          })}
        </div>
      )}
    </main>
  );
}
