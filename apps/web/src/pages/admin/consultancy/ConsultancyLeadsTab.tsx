import * as React from "react";
import { MessageCircle, Phone } from "lucide-react";
import {
  buildWhatsAppLink,
  type EnquiryDto,
  type EnquiryStatus,
} from "@devashish/shared";
import { updateAdminEnquiryStatus } from "@/api/admin";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  SelectField,
  StatusBadge,
} from "@/components/ui";
import { formatDateTimeInr, getFriendlyErrorMessage } from "@/lib/utils";

const STATUS_OPTIONS: Array<{ value: EnquiryStatus; label: string }> = [
  { value: "new", label: "New Request" },
  { value: "contacted", label: "Contacted" },
  { value: "quoted", label: "Proposal Sent" },
  { value: "won", label: "Converted" },
  { value: "lost", label: "Closed" },
];

interface ParsedAnswer {
  fieldId?: string;
  key?: string;
  label?: string;
  type?: string;
  value?: string | string[] | boolean;
}

export function ConsultancyLeadsTab({
  leads,
  onReload,
}: {
  leads: EnquiryDto[];
  onReload: () => Promise<void>;
}) {
  const [error, setError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  async function handleStatusChange(id: string, status: string) {
    setError(null);
    setBusyId(id);
    try {
      await updateAdminEnquiryStatus(id, status);
      await onReload();
    } catch (err) {
      setError(
        getFriendlyErrorMessage(err, "Unable to update consultancy lead."),
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error ? <Alert variant="error">{error}</Alert> : null}

      {leads.length === 0 ? (
        <EmptyState
          title="No consultancy form submissions yet"
          description="Submissions from the custom consultancy checklist on /consultancy will appear here with every checked service and answer."
        />
      ) : (
        <div className="space-y-4">
          {leads.map((lead) => {
            const answers = Array.isArray(lead.productsJson)
              ? (lead.productsJson as ParsedAnswer[])
              : [];
            const waUrl = buildWhatsAppLink(lead.whatsapp || lead.phone, {
              skipDefaultGreeting: true,
              customMessage: `Hello ${lead.name}, following up on your consultancy request with Devashish Perfumery House.`,
            });

            return (
              <Card key={lead.id} className="bg-surface">
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif text-lg font-semibold text-charcoal">
                          {lead.name}
                        </h3>
                        {lead.companyName ? (
                          <Badge variant="outline">{lead.companyName}</Badge>
                        ) : null}
                        <StatusBadge status={lead.status} />
                      </div>
                      <p className="text-xs text-muted">
                        {lead.city ? `${lead.city} • ` : ""}
                        {lead.businessType} &bull;{" "}
                        {formatDateTimeInr(lead.createdAt)}
                      </p>
                    </div>

                    <div className="w-44">
                      <SelectField
                        ariaLabel={`Stage for ${lead.name}`}
                        value={lead.status}
                        disabled={busyId === lead.id}
                        onValueChange={(next) =>
                          void handleStatusChange(lead.id, next)
                        }
                        options={STATUS_OPTIONS}
                        className="h-8 text-xs"
                      />
                    </div>
                  </div>

                  {answers.length > 0 ? (
                    <div className="space-y-2 rounded-lg border border-border-subtle bg-ivory p-3.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo">
                        Selected Services &amp; Form Answers
                      </p>
                      <div className="space-y-2">
                        {answers.map((ans, idx) => {
                          if (Array.isArray(ans.value)) {
                            if (ans.value.length === 0) return null;
                            return (
                              <div key={idx} className="space-y-1">
                                <p className="text-xs font-semibold text-charcoal">
                                  {ans.label}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {ans.value.map((v, vIdx) => (
                                    <Badge key={vIdx} variant="indigo">
                                      {v}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            );
                          }
                          if (typeof ans.value === "boolean") {
                            if (!ans.value) return null;
                            return (
                              <p
                                key={idx}
                                className="text-xs text-success font-medium"
                              >
                                ✓ {ans.label}
                              </p>
                            );
                          }
                          if (!ans.value || !String(ans.value).trim()) {
                            return null;
                          }
                          return (
                            <p key={idx} className="text-xs text-charcoal">
                              <strong className="text-muted">
                                {ans.label}:
                              </strong>{" "}
                              {String(ans.value)}
                            </p>
                          );
                        })}
                      </div>
                    </div>
                  ) : lead.message ? (
                    <p className="whitespace-pre-line rounded-md bg-ivory p-3 text-xs text-charcoal">
                      {lead.message}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3">
                    <Button asChild variant="outline" size="sm">
                      <a href={`tel:${lead.phone}`}>
                        <Phone
                          className="h-3.5 w-3.5 text-indigo"
                          aria-hidden="true"
                        />
                        {lead.phone}
                      </a>
                    </Button>
                    {waUrl ? (
                      <Button asChild variant="consultancy" size="sm">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          WhatsApp Lead
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
