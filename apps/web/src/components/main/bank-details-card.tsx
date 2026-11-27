import * as React from "react";
import {
  Building2,
  Check,
  Copy,
  Landmark,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import type { CompanyIdentitySettings } from "@devashish/shared";
import { Badge, Card, CardContent } from "@/components/ui";

function CopyChip({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = React.useState(false);

  function handleCopy() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className="inline-flex items-center gap-1 rounded border border-border-subtle bg-ivory px-2 py-0.5 text-[11px] font-medium text-charcoal hover:border-champagne hover:text-champagne transition-colors cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-success" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          Copy
        </>
      )}
    </button>
  );
}

export function BankDetailsCard({
  identity,
  compact = false,
}: {
  identity?: CompanyIdentitySettings;
  compact?: boolean;
}) {
  const accountName =
    identity?.bank_account_name ?? "Devashish Perfumery House";
  const bankName =
    identity?.bank_name ?? "HDFC Bank Ltd, Annpurna Road, Indore";
  const accountNumber = identity?.bank_account_number ?? "17717610000257";
  const ifsc = identity?.bank_ifsc ?? "HDFC0001771";
  const upiNumber = identity?.upi_number ?? "98275-08826";
  const upiApps = identity?.upi_apps ?? "Paytm, Google Pay, PhonePe";
  const terms =
    identity?.terms_conditions && identity.terms_conditions.length > 0
      ? identity.terms_conditions
      : [
          "Prices are excluding GST (18% GST billed additionally as shown).",
          "Rates are subject to change without prior notice due to unforeseen economic circumstances.",
          "We encourage everyone to place your order in advance.",
          "We deal in advance, No credit is entertained.",
          "Minimum order quantity 5 Kg.",
        ];

  return (
    <div
      className={
        compact
          ? "grid grid-cols-1 gap-5 lg:grid-cols-2"
          : "grid grid-cols-1 gap-6 lg:grid-cols-12"
      }
    >
      <Card
        className={
          compact
            ? "card-hover-lift bg-surface"
            : "card-hover-lift bg-surface lg:col-span-7"
        }
      >
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-champagne-soft text-champagne">
                <Landmark className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-champagne">
                  Official Business Banking
                </p>
                <h3 className="font-serif text-xl font-semibold text-charcoal">
                  Advance Order Bank Account Details
                </h3>
              </div>
            </div>
            <Badge variant="success">Verified NEFT / RTGS / IMPS</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-md border border-border-subtle bg-ivory/70 p-3.5 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Account Name
              </p>
              <p className="text-sm font-semibold text-charcoal">
                {accountName}
              </p>
            </div>

            <div className="rounded-md border border-border-subtle bg-ivory/70 p-3.5 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Bank Name &amp; Branch
              </p>
              <p className="text-sm font-semibold text-charcoal">{bankName}</p>
            </div>

            <div className="rounded-md border border-border-subtle bg-champagne-soft/45 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Account Number
                </p>
                <CopyChip value={accountNumber} label="Account Number" />
              </div>
              <p className="font-mono text-base font-bold tracking-wide text-charcoal">
                {accountNumber}
              </p>
            </div>

            <div className="rounded-md border border-border-subtle bg-champagne-soft/45 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  IFSC Code
                </p>
                <CopyChip value={ifsc} label="IFSC Code" />
              </div>
              <p className="font-mono text-base font-bold tracking-wide text-charcoal">
                {ifsc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-champagne/30 bg-champagne-soft/50 px-4 py-3">
            <div className="flex items-center gap-2.5 text-sm">
              <Smartphone className="h-4 w-4 text-champagne shrink-0" />
              <span>
                <strong className="text-charcoal">Digital Payments:</strong>{" "}
                <span className="text-muted">{upiApps} — </span>
                <span className="font-mono font-bold text-charcoal">
                  {upiNumber}
                </span>
              </span>
            </div>
            <CopyChip value={upiNumber} label="UPI Number" />
          </div>
        </CardContent>
      </Card>

      <Card
        className={
          compact
            ? "card-hover-lift bg-ivory"
            : "card-hover-lift bg-ivory lg:col-span-5"
        }
      >
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
            <ShieldCheck className="h-5 w-5 text-champagne" />
            <h3 className="font-serif text-xl font-semibold text-charcoal">
              Wholesale Terms &amp; Conditions
            </h3>
          </div>
          <ol className="space-y-2.5 text-sm text-charcoal list-decimal list-inside">
            {terms.map((rule, idx) => (
              <li key={idx} className="leading-relaxed">
                {rule}
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-2 pt-2 text-xs text-muted border-t border-border-subtle">
            <Building2 className="h-4 w-4 text-champagne shrink-0" />
            <span>
              Indore (M.P.) • Your Trusted Fragrance Manufacturing Partner
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
