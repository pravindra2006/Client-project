import { BankDetailsCard, BulkEnquiryForm } from "@/components/main";
import { PageHeader } from "@/components/ui";
import { useMainShellContext } from "@/lib/state";

export function EnquiryPage() {
  const shell = useMainShellContext();
  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <PageHeader
        eyebrow="Wholesale & Bulk Supply"
        title="Bulk Quotation & Sample Request"
        className="border-b border-border-subtle pb-6"
      />
      <BulkEnquiryForm
        sourcePage="/enquiry"
        whatsappNumber={shell?.identity?.whatsapp}
      />
      <section aria-labelledby="enquiry-bank-heading" className="space-y-4">
        <h2
          id="enquiry-bank-heading"
          className="font-serif text-2xl font-semibold text-charcoal"
        >
          Official Bank Details &amp; Advance Order Policy
        </h2>
        <BankDetailsCard identity={shell?.identity} />
      </section>
    </main>
  );
}
