import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { BankDetailsCard, BulkEnquiryForm } from "@/components/main";
import { Card, CardContent, PageHeader } from "@/components/ui";
import { useMainShellContext } from "@/lib/state";

export function ContactPage() {
  const shell = useMainShellContext();
  const id = shell?.identity ?? {};

  return (
    <main className="section-container py-12 space-y-10">
      <PageHeader
        eyebrow="Multi-Location B2B Desk"
        title={`Contact ${id.business_name ?? "Devashish Perfumery House"}`}
        className="border-b border-border-subtle pb-6"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-4">
          <Card className="bg-champagne-soft/50">
            <CardContent className="p-6 space-y-3 text-sm">
              <h2 className="font-serif text-xl font-semibold">
                Direct Channels
              </h2>
              {id.phone ? (
                <p className="flex items-center gap-2">
                  <Phone
                    className="h-4 w-4 text-champagne"
                    aria-hidden="true"
                  />{" "}
                  {id.phone}
                </p>
              ) : null}
              {id.primary_email ? (
                <p className="flex items-center gap-2 break-all">
                  <Mail className="h-4 w-4 text-champagne" aria-hidden="true" />{" "}
                  {id.primary_email}
                </p>
              ) : null}
              {id.working_hours ? (
                <p className="flex items-center gap-2 text-muted">
                  <Clock
                    className="h-4 w-4 text-champagne"
                    aria-hidden="true"
                  />{" "}
                  {id.working_hours}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 space-y-3 text-xs">
              <h2 className="font-serif text-xl font-semibold">
                Indore Facilities
              </h2>
              {id.palda_address ? (
                <p className="flex items-start gap-2">
                  <MapPin
                    className="h-4 w-4 text-champagne shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Palda:</strong> {id.palda_address}
                  </span>
                </p>
              ) : null}
              {id.machal_address ? (
                <p className="flex items-start gap-2">
                  <MapPin
                    className="h-4 w-4 text-champagne shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Machal:</strong> {id.machal_address}
                  </span>
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <BulkEnquiryForm sourcePage="/contact" whatsappNumber={id.whatsapp} />
        </div>
      </div>

      <section id="bank-details" className="pt-4 space-y-4">
        <BankDetailsCard identity={id} />
      </section>
    </main>
  );
}
