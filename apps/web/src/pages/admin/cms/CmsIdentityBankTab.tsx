import * as React from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { CompanyIdentitySettings } from "@devashish/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
} from "@/components/ui";

export function CmsIdentityBankTab({
  initialIdentity,
  onPutCms,
}: {
  initialIdentity: CompanyIdentitySettings;
  onPutCms: (
    payload: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
}) {
  const [identity, setIdentity] =
    React.useState<CompanyIdentitySettings>(initialIdentity);
  const [termsList, setTermsList] = React.useState<string[]>(
    initialIdentity.terms_conditions ?? [],
  );

  React.useEffect(() => {
    setIdentity(initialIdentity);
    setTermsList(initialIdentity.terms_conditions ?? []);
  }, [initialIdentity]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Company Information &amp; Contact Channels</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <FormField label="Registered Business Name" htmlFor="id-bname">
            <Input
              id="id-bname"
              value={identity.business_name ?? ""}
              onChange={(e) =>
                setIdentity({ ...identity, business_name: e.target.value })
              }
            />
          </FormField>
          <FormField label="Founder Name" htmlFor="id-founder">
            <Input
              id="id-founder"
              value={identity.founder ?? ""}
              onChange={(e) =>
                setIdentity({ ...identity, founder: e.target.value })
              }
            />
          </FormField>
          <FormField label="Established Year" htmlFor="id-est">
            <Input
              id="id-est"
              type="number"
              value={identity.established_year ?? 2002}
              onChange={(e) =>
                setIdentity({
                  ...identity,
                  established_year: Number(e.target.value),
                })
              }
            />
          </FormField>
          <FormField label="Business Phone" htmlFor="id-phone">
            <Input
              id="id-phone"
              value={identity.phone ?? ""}
              onChange={(e) =>
                setIdentity({ ...identity, phone: e.target.value })
              }
            />
          </FormField>
          <FormField label="WhatsApp Sales Number" htmlFor="id-wa">
            <Input
              id="id-wa"
              value={identity.whatsapp ?? ""}
              onChange={(e) =>
                setIdentity({ ...identity, whatsapp: e.target.value })
              }
            />
          </FormField>
          <FormField label="Official Email" htmlFor="id-email">
            <Input
              id="id-email"
              value={identity.primary_email ?? ""}
              onChange={(e) =>
                setIdentity({ ...identity, primary_email: e.target.value })
              }
            />
          </FormField>
          <FormField label="Office &amp; Plant Hours" htmlFor="id-hours">
            <Input
              id="id-hours"
              value={identity.working_hours ?? ""}
              onChange={(e) =>
                setIdentity({ ...identity, working_hours: e.target.value })
              }
            />
          </FormField>
          <FormField label="Palda Plant Address" htmlFor="id-palda">
            <Input
              id="id-palda"
              value={identity.palda_address ?? ""}
              onChange={(e) =>
                setIdentity({ ...identity, palda_address: e.target.value })
              }
            />
          </FormField>
          <FormField label="Machal Plant Address" htmlFor="id-machal">
            <Input
              id="id-machal"
              value={identity.machal_address ?? ""}
              onChange={(e) =>
                setIdentity({ ...identity, machal_address: e.target.value })
              }
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Official Bank Account &amp; UPI Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FormField label="Account Holder Name" htmlFor="id-aname">
              <Input
                id="id-aname"
                value={identity.bank_account_name ?? ""}
                onChange={(e) =>
                  setIdentity({
                    ...identity,
                    bank_account_name: e.target.value,
                  })
                }
              />
            </FormField>
            <FormField label="Bank Name &amp; Branch" htmlFor="id-bbranch">
              <Input
                id="id-bbranch"
                value={identity.bank_name ?? ""}
                onChange={(e) =>
                  setIdentity({ ...identity, bank_name: e.target.value })
                }
              />
            </FormField>
            <FormField label="Account Number" htmlFor="id-anum">
              <Input
                id="id-anum"
                value={identity.bank_account_number ?? ""}
                onChange={(e) =>
                  setIdentity({
                    ...identity,
                    bank_account_number: e.target.value,
                  })
                }
              />
            </FormField>
            <FormField label="IFSC Code" htmlFor="id-ifsc">
              <Input
                id="id-ifsc"
                value={identity.bank_ifsc ?? ""}
                onChange={(e) =>
                  setIdentity({ ...identity, bank_ifsc: e.target.value })
                }
              />
            </FormField>
            <FormField label="Accepted UPI Apps" htmlFor="id-upiapps">
              <Input
                id="id-upiapps"
                placeholder="Paytm / GPay / PhonePe"
                value={identity.upi_apps ?? ""}
                onChange={(e) =>
                  setIdentity({ ...identity, upi_apps: e.target.value })
                }
              />
            </FormField>
            <FormField label="UPI Mobile / ID" htmlFor="id-upinum">
              <Input
                id="id-upinum"
                value={identity.upi_number ?? ""}
                onChange={(e) =>
                  setIdentity({ ...identity, upi_number: e.target.value })
                }
              />
            </FormField>
          </div>

          <div className="space-y-3 rounded-lg border border-border-subtle bg-champagne-soft/25 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Wholesale Order Terms ({termsList.length})
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTermsList([...termsList, ""])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Rule
              </Button>
            </div>
            <div className="space-y-2">
              {termsList.map((rule, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    aria-label={`Order term ${idx + 1}`}
                    placeholder="e.g. Prices exclude 18% GST and transport charges"
                    value={rule}
                    onChange={(e) => {
                      const next = [...termsList];
                      next[idx] = e.target.value;
                      setTermsList(next);
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove rule"
                    className="text-muted hover:text-locked shrink-0"
                    onClick={() =>
                      setTermsList(termsList.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <Button
            variant="primary"
            onClick={() =>
              void onPutCms(
                {
                  entity: "site_setting",
                  key: "company_identity",
                  groupName: "company",
                  valueJson: {
                    ...identity,
                    terms_conditions: termsList
                      .map((s) => s.trim())
                      .filter(Boolean),
                  },
                },
                "Company, contact & bank details saved.",
              )
            }
          >
            <Save className="h-4 w-4" aria-hidden="true" /> Save Company &amp;
            Bank Details
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
