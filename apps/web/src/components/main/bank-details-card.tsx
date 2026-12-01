import * as React from "react";
import { Check, Copy } from "lucide-react";
import type { CompanyIdentitySettings } from "@devashish/shared";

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
      className="inline-flex items-center gap-1 rounded border border-border-strong bg-surface px-2 py-0.5 text-[11px] font-medium text-charcoal hover:border-champagne hover:text-champagne transition-colors cursor-pointer"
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
          ? "grid grid-cols-1 gap-6 lg:grid-cols-2"
          : "grid grid-cols-1 gap-8 lg:grid-cols-12 rounded-lg border border-border-subtle bg-surface p-6 sm:p-8"
      }
    >
      <div className={compact ? "space-y-4" : "lg:col-span-7 space-y-5"}>
        <div className="border-b border-border-subtle pb-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne">
            Official Trade Banking
          </p>
          <h3 className="font-serif text-2xl font-semibold text-charcoal mt-0.5">
            HDFC Bank Account &amp; Digital Payment Details
          </h3>
        </div>

        <dl className="divide-y divide-border-subtle text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-xs uppercase tracking-wider text-muted">
              Account Name
            </dt>
            <dd className="font-semibold text-charcoal">{accountName}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-xs uppercase tracking-wider text-muted">
              Bank &amp; Branch
            </dt>
            <dd className="font-semibold text-charcoal">{bankName}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-xs uppercase tracking-wider text-muted">
              Account Number
            </dt>
            <dd className="flex items-center gap-2 font-mono font-bold text-charcoal">
              {accountNumber}
              <CopyChip value={accountNumber} label="Account Number" />
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-xs uppercase tracking-wider text-muted">
              IFSC Code
            </dt>
            <dd className="flex items-center gap-2 font-mono font-bold text-charcoal">
              {ifsc}
              <CopyChip value={ifsc} label="IFSC Code" />
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-xs uppercase tracking-wider text-muted">
              {upiApps}
            </dt>
            <dd className="flex items-center gap-2 font-mono font-bold text-charcoal">
              {upiNumber}
              <CopyChip value={upiNumber} label="UPI Number" />
            </dd>
          </div>
        </dl>
      </div>

      <div
        className={
          compact
            ? "rounded-md bg-ivory p-5 space-y-3"
            : "lg:col-span-5 rounded-md border border-border-subtle bg-ivory p-6 space-y-3"
        }
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-champagne">
          Trade Policy
        </p>
        <h4 className="font-serif text-xl font-semibold text-charcoal">
          Terms &amp; Conditions
        </h4>
        <ol className="space-y-2 text-xs text-charcoal/90 list-decimal list-inside leading-relaxed">
          {terms.map((rule, idx) => (
            <li key={idx}>{rule}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
