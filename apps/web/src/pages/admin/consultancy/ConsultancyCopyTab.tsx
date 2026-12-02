import * as React from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { ConsultancyConfigSettings } from "@devashish/shared";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  Textarea,
} from "@/components/ui";

export function ConsultancyCopyTab({
  initialConfig,
  onSaveEntity,
}: {
  initialConfig: ConsultancyConfigSettings;
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
}) {
  const [cfg, setCfg] =
    React.useState<ConsultancyConfigSettings>(initialConfig);
  const [benefitsList, setBenefitsList] = React.useState<string[]>(
    initialConfig.benefitsList ?? [],
  );

  React.useEffect(() => {
    setCfg(initialConfig);
    setBenefitsList(initialConfig.benefitsList ?? []);
  }, [initialConfig]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Header &amp; Hero Banner Text</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FormField label="Portal Brand Title" htmlFor="c-brand">
              <Input
                id="c-brand"
                value={cfg.brandTitle ?? ""}
                onChange={(e) => setCfg({ ...cfg, brandTitle: e.target.value })}
              />
            </FormField>
            <FormField label="Back to Main Store Button" htmlFor="c-back">
              <Input
                id="c-back"
                value={cfg.backToStoreLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, backToStoreLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Top Login Button Text" htmlFor="c-hlogin">
              <Input
                id="c-hlogin"
                value={cfg.headerLoginLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, headerLoginLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Top Plans Button Text" htmlFor="c-hplans">
              <Input
                id="c-hplans"
                value={cfg.headerPlansLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, headerPlansLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Hero Top Tagline" htmlFor="c-heyebrow">
              <Input
                id="c-heyebrow"
                value={cfg.heroEyebrow ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, heroEyebrow: e.target.value })
                }
              />
            </FormField>
            <FormField label="Hero Main Headline" htmlFor="c-hhead">
              <Input
                id="c-hhead"
                value={cfg.heroHeadline ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, heroHeadline: e.target.value })
                }
              />
            </FormField>
            <FormField label="Primary Button Text" htmlFor="c-hpcta">
              <Input
                id="c-hpcta"
                value={cfg.heroPrimaryCtaLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, heroPrimaryCtaLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Secondary Button Text" htmlFor="c-hscta">
              <Input
                id="c-hscta"
                value={cfg.heroSecondaryCtaLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, heroSecondaryCtaLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Benefits Card Title" htmlFor="c-bhead">
              <Input
                id="c-bhead"
                value={cfg.benefitsHeading ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, benefitsHeading: e.target.value })
                }
              />
            </FormField>
          </div>

          <FormField label="Hero Description" htmlFor="c-hsub">
            <Textarea
              id="c-hsub"
              rows={2}
              value={cfg.heroSubheadline ?? ""}
              onChange={(e) =>
                setCfg({ ...cfg, heroSubheadline: e.target.value })
              }
            />
          </FormField>

          <div className="space-y-2 rounded-lg border border-border-subtle bg-champagne-soft/25 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Included Membership Highlights ({benefitsList.length})
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setBenefitsList([...benefitsList, ""])}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {benefitsList.map((line, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    aria-label={`Benefit item ${idx + 1}`}
                    placeholder="Benefit bullet..."
                    value={line}
                    onChange={(e) => {
                      const next = [...benefitsList];
                      next[idx] = e.target.value;
                      setBenefitsList(next);
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove benefit"
                    className="text-muted hover:text-locked shrink-0"
                    onClick={() =>
                      setBenefitsList(benefitsList.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Directory Preview, Plans &amp; Member Messages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FormField label="Preview Table Heading" htmlFor="c-lhead">
              <Input
                id="c-lhead"
                value={cfg.ledgerHeading ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, ledgerHeading: e.target.value })
                }
              />
            </FormField>
            <FormField label="Locked Contact Badge" htmlFor="c-lock">
              <Input
                id="c-lock"
                value={cfg.lockedContactLabel ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, lockedContactLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Sample Preview Rows Shown" htmlFor="c-rows">
              <Input
                id="c-rows"
                type="number"
                min={1}
                max={20}
                value={cfg.previewRowLimit ?? 6}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    previewRowLimit: Number(e.target.value) || 6,
                  })
                }
              />
            </FormField>
            <FormField label="Plans Section Title" htmlFor="c-phead">
              <Input
                id="c-phead"
                value={cfg.plansHeading ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, plansHeading: e.target.value })
                }
              />
            </FormField>
            <FormField label="Locked Portal Title" htmlFor="c-lportal">
              <Input
                id="c-lportal"
                value={cfg.portalLockedTitle ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, portalLockedTitle: e.target.value })
                }
              />
            </FormField>
            <FormField label="Portal Footer Title" htmlFor="c-ftitle">
              <Input
                id="c-ftitle"
                value={cfg.footerTitle ?? ""}
                onChange={(e) =>
                  setCfg({ ...cfg, footerTitle: e.target.value })
                }
              />
            </FormField>
          </div>

          <FormField
            label="Message Shown to Non-Subscribed Visitors"
            htmlFor="c-ldesc"
          >
            <Textarea
              id="c-ldesc"
              rows={2}
              value={cfg.portalLockedDescription ?? ""}
              onChange={(e) =>
                setCfg({ ...cfg, portalLockedDescription: e.target.value })
              }
            />
          </FormField>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Checkbox
              checked={cfg.enableCsvExport !== false}
              onChange={(e) =>
                setCfg({ ...cfg, enableCsvExport: e.target.checked })
              }
            />
            Allow paid members to download the city vendor list as CSV
          </label>

          <div>
            <Button
              variant="consultancy"
              onClick={() =>
                void onSaveEntity(
                  {
                    entity: "consultancy_config",
                    config: {
                      ...cfg,
                      benefitsList: benefitsList
                        .map((s) => s.trim())
                        .filter(Boolean),
                    },
                  },
                  "Consultancy page settings saved.",
                )
              }
            >
              <Save className="h-4 w-4" aria-hidden="true" /> Save Page Settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
