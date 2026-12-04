import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  slugify,
  type ConsultancyConfigSettings,
  type ConsultancyFormConfig,
  type ConsultancyFormField,
  type ConsultancyFormFieldType,
  type ConsultancyFormOption,
} from "@devashish/shared";
import { makeConsultancyUid, reorderList } from "@/components/consultancy";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  SelectField,
  StatusBadge,
  Textarea,
} from "@/components/ui";

const FIELD_TYPE_LABELS: Record<ConsultancyFormFieldType, string> = {
  checkbox_group: "Checkbox Group (Multi-Select)",
  checkbox: "Single Checkbox",
  select: "Dropdown Select",
  radio: "Radio Choice",
  text: "Short Text Input",
  tel: "Phone / WhatsApp Input",
  email: "Email Input",
  textarea: "Long Text / Notes",
};

const CHOICE_TYPES: ConsultancyFormFieldType[] = [
  "checkbox_group",
  "select",
  "radio",
];

function createEmptyField(
  type: ConsultancyFormFieldType,
  order: number,
): ConsultancyFormField {
  const defaultLabels: Record<ConsultancyFormFieldType, string> = {
    checkbox_group: "New Service Checklist",
    checkbox: "New Confirmation Checkbox",
    select: "New Dropdown Selection",
    radio: "New Single Choice Option",
    text: "New Text Field",
    tel: "Alternate Contact Number",
    email: "Business Email",
    textarea: "Additional Details",
  };
  const label = defaultLabels[type];
  return {
    id: makeConsultancyUid("fld"),
    key: `${slugify(label).replace(/-/g, "_")}_${order}`,
    label,
    type,
    placeholder:
      CHOICE_TYPES.includes(type) || type === "checkbox" ? "" : "Enter here...",
    helpText: "",
    required: false,
    width:
      CHOICE_TYPES.includes(type) || type === "textarea" || type === "checkbox"
        ? "full"
        : "half",
    isVisible: true,
    sortOrder: order,
    syncVendorCategories: false,
    options: CHOICE_TYPES.includes(type)
      ? [
          {
            id: makeConsultancyUid("opt"),
            label: "Option 1",
            isVisible: true,
            sortOrder: 1,
          },
          {
            id: makeConsultancyUid("opt"),
            label: "Option 2",
            isVisible: true,
            sortOrder: 2,
          },
        ]
      : undefined,
  };
}

export function ConsultancyFormBuilderTab({
  config,
  onSaveConfig,
}: {
  config: ConsultancyConfigSettings;
  onSaveConfig: (
    nextConfig: ConsultancyConfigSettings,
    message: string,
  ) => Promise<boolean>;
}) {
  const [formCfg, setFormCfg] = React.useState<ConsultancyFormConfig>(
    () =>
      config.formConfig ?? {
        heading: "Tell Us Which Vendors & Services You Need",
        submitLabel: "Submit Consultancy Request",
        fields: [],
      },
  );
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (config.formConfig) {
      setFormCfg(config.formConfig);
    }
  }, [config.formConfig]);

  const sortedFields = React.useMemo(
    () => [...(formCfg.fields ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [formCfg.fields],
  );

  async function persistForm(
    nextForm: ConsultancyFormConfig,
    message: string,
  ): Promise<boolean> {
    setFormCfg(nextForm);
    setSaving(true);
    try {
      return await onSaveConfig({ ...config, formConfig: nextForm }, message);
    } finally {
      setSaving(false);
    }
  }

  function updateFieldLocal(
    fieldId: string,
    patch: Partial<ConsultancyFormField>,
  ) {
    setFormCfg((prev) => ({
      ...prev,
      fields: prev.fields.map((f) =>
        f.id === fieldId ? { ...f, ...patch } : f,
      ),
    }));
  }

  function addNewField(type: ConsultancyFormFieldType) {
    const newField = createEmptyField(type, sortedFields.length + 1);
    const nextForm: ConsultancyFormConfig = {
      ...formCfg,
      fields: [...sortedFields, newField],
    };
    setExpandedId(newField.id);
    void persistForm(
      nextForm,
      `Added "${FIELD_TYPE_LABELS[type]}" field to Consultancy Form.`,
    );
  }

  function addOptionToField(fieldId: string) {
    const field = sortedFields.find((f) => f.id === fieldId);
    if (!field) return;
    const currentOpts = [...(field.options ?? [])];
    const nextOpt: ConsultancyFormOption = {
      id: makeConsultancyUid("opt"),
      label: `New Option ${currentOpts.length + 1}`,
      description: "",
      isVisible: true,
      sortOrder: currentOpts.length + 1,
    };
    updateFieldLocal(fieldId, { options: [...currentOpts, nextOpt] });
  }

  function updateOptionInField(
    fieldId: string,
    optId: string,
    patch: Partial<ConsultancyFormOption>,
  ) {
    const field = sortedFields.find((f) => f.id === fieldId);
    if (!field) return;
    const nextOpts = (field.options ?? []).map((o) =>
      o.id === optId ? { ...o, ...patch } : o,
    );
    updateFieldLocal(fieldId, { options: nextOpts });
  }

  function removeOptionFromField(fieldId: string, optId: string) {
    const field = sortedFields.find((f) => f.id === fieldId);
    if (!field) return;
    updateFieldLocal(fieldId, {
      options: (field.options ?? []).filter((o) => o.id !== optId),
    });
  }

  function moveOptionInField(
    fieldId: string,
    index: number,
    direction: -1 | 1,
  ) {
    const field = sortedFields.find((f) => f.id === fieldId);
    if (!field) return;
    const sortedOpts = [...(field.options ?? [])].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    updateFieldLocal(fieldId, {
      options: reorderList(sortedOpts, index, direction),
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Consultancy Form Copy &amp; WhatsApp Handoff</CardTitle>
          <Button
            variant="consultancy"
            isLoading={saving}
            onClick={() =>
              void persistForm(formCfg, "Consultancy form & checkboxes saved.")
            }
          >
            <Save className="h-4 w-4" aria-hidden="true" /> Save Form Settings
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <FormField label="Form Eyebrow" htmlFor="fb-eyebrow">
              <Input
                id="fb-eyebrow"
                value={formCfg.eyebrow ?? ""}
                onChange={(e) =>
                  setFormCfg({ ...formCfg, eyebrow: e.target.value })
                }
              />
            </FormField>
            <FormField label="Form Heading" htmlFor="fb-heading">
              <Input
                id="fb-heading"
                value={formCfg.heading ?? ""}
                onChange={(e) =>
                  setFormCfg({ ...formCfg, heading: e.target.value })
                }
              />
            </FormField>
            <FormField label="Submit Button Label" htmlFor="fb-submit">
              <Input
                id="fb-submit"
                value={formCfg.submitLabel ?? ""}
                onChange={(e) =>
                  setFormCfg({ ...formCfg, submitLabel: e.target.value })
                }
              />
            </FormField>
            <FormField label="Success Title" htmlFor="fb-suc-title">
              <Input
                id="fb-suc-title"
                value={formCfg.successHeading ?? ""}
                onChange={(e) =>
                  setFormCfg({ ...formCfg, successHeading: e.target.value })
                }
              />
            </FormField>
            <FormField label="WhatsApp Number (for handoff)" htmlFor="fb-wa">
              <Input
                id="fb-wa"
                placeholder="+91 75668 06680"
                value={formCfg.whatsappNumber ?? ""}
                onChange={(e) =>
                  setFormCfg({ ...formCfg, whatsappNumber: e.target.value })
                }
              />
            </FormField>
            <FormField label="WhatsApp Button Label" htmlFor="fb-wa-btn">
              <Input
                id="fb-wa-btn"
                value={formCfg.whatsappButtonLabel ?? ""}
                onChange={(e) =>
                  setFormCfg({
                    ...formCfg,
                    whatsappButtonLabel: e.target.value,
                  })
                }
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Form Subtitle / Description" htmlFor="fb-desc">
              <Textarea
                id="fb-desc"
                rows={2}
                value={formCfg.description ?? ""}
                onChange={(e) =>
                  setFormCfg({ ...formCfg, description: e.target.value })
                }
              />
            </FormField>
            <FormField label="Success Message" htmlFor="fb-suc-msg">
              <Textarea
                id="fb-suc-msg"
                rows={2}
                value={formCfg.successMessage ?? ""}
                onChange={(e) =>
                  setFormCfg({ ...formCfg, successMessage: e.target.value })
                }
              />
            </FormField>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <Checkbox
              checked={formCfg.enableWhatsappHandoff !== false}
              onChange={(e) =>
                setFormCfg({
                  ...formCfg,
                  enableWhatsappHandoff: e.target.checked,
                })
              }
            />
            Show &ldquo;Send Checklist on WhatsApp&rdquo; quick button after
            form submission
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add New Field or Checkbox to Consultancy Form</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="consultancy"
            size="sm"
            disabled={saving}
            onClick={() => addNewField("checkbox_group")}
          >
            <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" /> + New
            Checkbox Group
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => addNewField("checkbox")}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> + Single
            Checkbox
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => addNewField("select")}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> + Dropdown
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => addNewField("radio")}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> + Radio Choice
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => addNewField("text")}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> + Text Input
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => addNewField("textarea")}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> + Notes Box
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-charcoal">
            Form Fields &amp; Checkboxes ({sortedFields.length})
          </h2>
          <Button
            variant="consultancy"
            size="sm"
            isLoading={saving}
            onClick={() =>
              void persistForm(formCfg, "All form fields & checkboxes saved.")
            }
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save All Field
            Edits
          </Button>
        </div>

        {sortedFields.map((field, idx) => {
          const isExpanded = expandedId === field.id;
          const visible = field.isVisible !== false;
          const isChoice = CHOICE_TYPES.includes(field.type);
          const sortedOptions = [...(field.options ?? [])].sort(
            (a, b) => a.sortOrder - b.sortOrder,
          );

          return (
            <Card
              key={field.id}
              className={visible ? "bg-surface" : "bg-ivory opacity-75"}
            >
              <CardContent className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="indigo">
                        {FIELD_TYPE_LABELS[field.type]}
                      </Badge>
                      {field.required ? (
                        <Badge variant="champagne">Required</Badge>
                      ) : null}
                      {field.syncVendorCategories ? (
                        <Badge variant="outline">
                          Auto-Synced w/ Vendor Categories
                        </Badge>
                      ) : null}
                      <StatusBadge
                        status={visible ? "active" : "revoked"}
                        label={visible ? "Visible" : "Hidden"}
                      />
                    </div>
                    <p className="font-semibold text-sm text-charcoal">
                      {field.label}
                    </p>
                    <p className="text-xs font-mono text-muted">
                      key: {field.key} &bull; width: {field.width}
                      {isChoice
                        ? ` • ${sortedOptions.length} custom option${sortedOptions.length === 1 ? "" : "s"}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={idx === 0 || saving}
                      aria-label={`Move ${field.label} up`}
                      onClick={() =>
                        void persistForm(
                          {
                            ...formCfg,
                            fields: reorderList(sortedFields, idx, -1),
                          },
                          "Field order updated.",
                        )
                      }
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={idx === sortedFields.length - 1 || saving}
                      aria-label={`Move ${field.label} down`}
                      onClick={() =>
                        void persistForm(
                          {
                            ...formCfg,
                            fields: reorderList(sortedFields, idx, 1),
                          },
                          "Field order updated.",
                        )
                      }
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : field.id)
                      }
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      )}
                      {isExpanded ? "Close Editor" : "Edit Field & Options"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={saving}
                      onClick={() =>
                        void persistForm(
                          {
                            ...formCfg,
                            fields: sortedFields.map((f) =>
                              f.id === field.id
                                ? { ...f, isVisible: !visible }
                                : f,
                            ),
                          },
                          visible
                            ? `Hidden "${field.label}".`
                            : `Shown "${field.label}".`,
                        )
                      }
                    >
                      {visible ? (
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {visible ? "Hide" : "Show"}
                    </Button>
                    <Button
                      variant="locked"
                      size="sm"
                      disabled={saving}
                      aria-label={`Delete field ${field.label}`}
                      onClick={() =>
                        void persistForm(
                          {
                            ...formCfg,
                            fields: sortedFields.filter(
                              (f) => f.id !== field.id,
                            ),
                          },
                          `Removed "${field.label}".`,
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {isExpanded ? (
                  <div className="space-y-4 border-t border-border-subtle pt-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
                      <FormField
                        label="Field Label"
                        htmlFor={`fl-label-${field.id}`}
                      >
                        <Input
                          id={`fl-label-${field.id}`}
                          value={field.label}
                          onChange={(e) =>
                            updateFieldLocal(field.id, {
                              label: e.target.value,
                            })
                          }
                        />
                      </FormField>

                      <FormField
                        label="Field Type"
                        htmlFor={`fl-type-${field.id}`}
                      >
                        <SelectField
                          id={`fl-type-${field.id}`}
                          value={field.type}
                          onValueChange={(nextType) =>
                            updateFieldLocal(field.id, {
                              type: nextType as ConsultancyFormFieldType,
                              options:
                                CHOICE_TYPES.includes(
                                  nextType as ConsultancyFormFieldType,
                                ) && !field.options?.length
                                  ? [
                                      {
                                        id: makeConsultancyUid("opt"),
                                        label: "Option 1",
                                        isVisible: true,
                                        sortOrder: 1,
                                      },
                                    ]
                                  : field.options,
                            })
                          }
                          options={Object.entries(FIELD_TYPE_LABELS).map(
                            ([val, label]) => ({ value: val, label }),
                          )}
                        />
                      </FormField>

                      <FormField
                        label="Layout Width"
                        htmlFor={`fl-width-${field.id}`}
                      >
                        <SelectField
                          id={`fl-width-${field.id}`}
                          value={field.width}
                          onValueChange={(w) =>
                            updateFieldLocal(field.id, {
                              width: w as "half" | "full",
                            })
                          }
                          options={[
                            { value: "full", label: "Full Width Row" },
                            { value: "half", label: "Half Width (2 Columns)" },
                          ]}
                        />
                      </FormField>

                      <FormField
                        label="Placeholder Text"
                        htmlFor={`fl-ph-${field.id}`}
                      >
                        <Input
                          id={`fl-ph-${field.id}`}
                          value={field.placeholder ?? ""}
                          onChange={(e) =>
                            updateFieldLocal(field.id, {
                              placeholder: e.target.value,
                            })
                          }
                        />
                      </FormField>
                    </div>

                    <FormField
                      label="Helper / Sub-Hint Text"
                      htmlFor={`fl-help-${field.id}`}
                    >
                      <Input
                        id={`fl-help-${field.id}`}
                        value={field.helpText ?? ""}
                        onChange={(e) =>
                          updateFieldLocal(field.id, {
                            helpText: e.target.value,
                          })
                        }
                      />
                    </FormField>

                    <div className="flex flex-wrap gap-5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <Checkbox
                          checked={field.required}
                          onChange={(e) =>
                            updateFieldLocal(field.id, {
                              required: e.target.checked,
                            })
                          }
                        />
                        Required Field
                      </label>

                      {isChoice ? (
                        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <Checkbox
                            checked={Boolean(field.syncVendorCategories)}
                            onChange={(e) =>
                              updateFieldLocal(field.id, {
                                syncVendorCategories: e.target.checked,
                              })
                            }
                          />
                          Auto-include all active Vendor &amp; Service
                          Categories as checkboxes/options
                        </label>
                      ) : null}
                    </div>

                    {isChoice ? (
                      <div className="space-y-3 rounded-lg border border-border-subtle bg-champagne-soft/20 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">
                            Custom Checkbox / Choice Options (
                            {sortedOptions.length})
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => addOptionToField(field.id)}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />{" "}
                            Add Option
                          </Button>
                        </div>

                        {sortedOptions.length === 0 ? (
                          <p className="text-xs text-muted">
                            No custom options added yet.
                            {field.syncVendorCategories
                              ? " Active Vendor Categories are still shown automatically."
                              : " Click Add Option above to create checkboxes."}
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {sortedOptions.map((opt, optIdx) => (
                              <div
                                key={opt.id}
                                className="flex flex-col gap-2 rounded-md border border-border-subtle bg-surface p-2.5 sm:flex-row sm:items-center"
                              >
                                <Input
                                  aria-label={`Option ${optIdx + 1} label`}
                                  placeholder="Checkbox / option label"
                                  value={opt.label}
                                  onChange={(e) =>
                                    updateOptionInField(field.id, opt.id, {
                                      label: e.target.value,
                                    })
                                  }
                                />
                                <Input
                                  aria-label={`Option ${optIdx + 1} subtext`}
                                  placeholder="Optional sub-note"
                                  value={opt.description ?? ""}
                                  onChange={(e) =>
                                    updateOptionInField(field.id, opt.id, {
                                      description: e.target.value,
                                    })
                                  }
                                />
                                <div className="flex items-center gap-1 shrink-0">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={optIdx === 0}
                                    aria-label="Move option up"
                                    onClick={() =>
                                      moveOptionInField(field.id, optIdx, -1)
                                    }
                                  >
                                    <ArrowUp
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    disabled={
                                      optIdx === sortedOptions.length - 1
                                    }
                                    aria-label="Move option down"
                                    onClick={() =>
                                      moveOptionInField(field.id, optIdx, 1)
                                    }
                                  >
                                    <ArrowDown
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      updateOptionInField(field.id, opt.id, {
                                        isVisible: opt.isVisible === false,
                                      })
                                    }
                                  >
                                    {opt.isVisible !== false ? "Hide" : "Show"}
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="text-locked"
                                    aria-label="Delete option"
                                    onClick={() =>
                                      removeOptionFromField(field.id, opt.id)
                                    }
                                  >
                                    <Trash2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : null}

                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="consultancy"
                        size="sm"
                        isLoading={saving}
                        onClick={() =>
                          void persistForm(
                            formCfg,
                            `Saved "${field.label}" changes.`,
                          )
                        }
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" /> Save
                        Field Changes
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
