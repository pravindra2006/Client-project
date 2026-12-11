import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import * as React from "react";
import { CheckCircle2, MessageCircle, RotateCcw, Send } from "lucide-react";
import {
  buildWhatsAppLink,
  type ConsultancyConfigSettings,
  type ConsultancyFormField,
} from "@devashish/shared";
import {
  submitConsultancyRequest,
  type ConsultancyRequestAnswer,
} from "@/api/packages";
import { resolveEffectiveFieldOptions } from "@/components/consultancy";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormField,
  Input,
  SelectField,
  Textarea,
} from "@/components/ui";
import { getFriendlyErrorMessage } from "@/lib/utils";

type FieldValue = string | string[] | boolean;

function getDefaultFieldValue(field: ConsultancyFormField): FieldValue {
  if (field.type === "checkbox_group") return [];
  if (field.type === "checkbox") return false;
  return "";
}

export function ConsultancyIntakeForm({
  config,
  selectedCategories,
  onSyncSelectedCategories,
}: {
  config: ConsultancyConfigSettings;
  selectedCategories: string[];
  onSyncSelectedCategories: (labels: string[]) => void;
}) {
  const formCfg = config.formConfig;
  const vendorCategories = config.vendorCategories ?? [];
  const servicesList = config.services ?? [];
  const fields = React.useMemo(
    () =>
      [...(formCfg?.fields ?? [])]
        .filter((f) => f.isVisible !== false)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [formCfg?.fields],
  );

  const [values, setValues] = React.useState<Record<string, FieldValue>>({});
  const [honeypot, setHoneypot] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedResult, setSubmittedResult] = React.useState<{
    referenceCode: string;
    summaryText: string;
  } | null>(null);

  // Sync externally selected categories (from Category cards) into the primary synced checkbox_group
  const primarySyncedField = React.useMemo(
    () =>
      fields.find((f) => f.type === "checkbox_group" && f.syncVendorCategories),
    [fields],
  );

  React.useEffect(() => {
    if (!primarySyncedField) return;
    setValues((prev) => ({
      ...prev,
      [primarySyncedField.id]: selectedCategories,
    }));
  }, [primarySyncedField, selectedCategories]);

  function getValue(field: ConsultancyFormField): FieldValue {
    if (field.id in values) {
      return values[field.id] ?? getDefaultFieldValue(field);
    }
    return getDefaultFieldValue(field);
  }

  function setValue(field: ConsultancyFormField, next: FieldValue) {
    setValues((prev) => ({ ...prev, [field.id]: next }));
    if (
      primarySyncedField &&
      field.id === primarySyncedField.id &&
      Array.isArray(next)
    ) {
      onSyncSelectedCategories(next);
    }
  }

  function toggleCheckboxOption(
    field: ConsultancyFormField,
    optionLabel: string,
  ) {
    const cur = getValue(field);
    const list = Array.isArray(cur) ? cur : [];
    const next = list.includes(optionLabel)
      ? list.filter((item) => item !== optionLabel)
      : [...list, optionLabel];
    setValue(field, next);
  }

  function extractScalarByKeys(
    keys: string[],
    fallbackTypes?: string[],
  ): string {
    for (const k of keys) {
      const f = fields.find(
        (item) => item.key.toLowerCase() === k.toLowerCase(),
      );
      if (f) {
        const val = getValue(f);
        if (typeof val === "string" && val.trim()) return val.trim();
      }
    }
    if (fallbackTypes) {
      for (const t of fallbackTypes) {
        const f = fields.find((item) => item.type === t);
        if (f) {
          const val = getValue(f);
          if (typeof val === "string" && val.trim()) return val.trim();
        }
      }
    }
    return "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Dynamic validation based on admin-configured `required` flags
    for (const field of fields) {
      if (!field.required) continue;
      const val = getValue(field);
      if (field.type === "checkbox_group") {
        if (!Array.isArray(val) || val.length === 0) {
          setError(`Please select at least one option for "${field.label}".`);
          return;
        }
      } else if (field.type === "checkbox") {
        if (val !== true) {
          setError(`Please check "${field.label}".`);
          return;
        }
      } else if (typeof val !== "string" || val.trim().length === 0) {
        setError(`Please fill in "${field.label}".`);
        return;
      }
    }

    const name =
      extractScalarByKeys(["full_name", "name"], ["text"]) ||
      "Consultancy Visitor";
    const phone =
      extractScalarByKeys(["phone", "whatsapp", "mobile"], ["tel"]) || "";
    const email = extractScalarByKeys(["email"], ["email"]);
    const city = extractScalarByKeys(["city", "location"]);
    const companyName = extractScalarByKeys([
      "company_name",
      "company",
      "brand",
    ]);
    const notes = extractScalarByKeys(["notes", "requirements"], ["textarea"]);
    const stage = extractScalarByKeys(["business_stage", "stage"]);

    if (phone.length < 7) {
      setError(
        "Please provide a valid phone or WhatsApp number (at least 7 digits).",
      );
      return;
    }

    const answers: ConsultancyRequestAnswer[] = fields.map((f) => ({
      fieldId: f.id,
      key: f.key,
      label: f.label,
      type: f.type,
      value: getValue(f),
    }));

    setSubmitting(true);
    try {
      const res = await submitConsultancyRequest({
        name,
        companyName,
        phone,
        email,
        city,
        businessType: stage || "Consultancy Request",
        notes,
        answers,
        website: honeypot,
      });

      const summaryLines = answers
        .map((a) => {
          if (Array.isArray(a.value) && a.value.length > 0) {
            return `${a.label}: ${a.value.join(", ")}`;
          }
          if (typeof a.value === "boolean" && a.value) {
            return `${a.label}: Yes`;
          }
          if (typeof a.value === "string" && a.value.trim()) {
            return `${a.label}: ${a.value.trim()}`;
          }
          return null;
        })
        .filter((line): line is string => Boolean(line));

      setSubmittedResult({
        referenceCode: res.referenceCode,
        summaryText: `Consultancy Checklist (${res.referenceCode}):\n${summaryLines.join("\n")}`,
      });
    } catch (err) {
      setError(
        getFriendlyErrorMessage(
          err,
          "Unable to submit your consultancy checklist right now. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!formCfg || fields.length === 0) {
    return null;
  }

  if (submittedResult) {
    const waHref =
      formCfg.enableWhatsappHandoff !== false
        ? buildWhatsAppLink(formCfg.whatsappNumber || "+91 75668 06680", {
            skipDefaultGreeting: true,
            customMessage: submittedResult.summaryText,
          })
        : null;

    return (
      <Card className="border-success/30 bg-surface">
        <CardContent className="p-6 sm:p-8 space-y-5 text-center max-w-2xl mx-auto">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <Badge variant="success">
              Reference: {submittedResult.referenceCode}
            </Badge>
            <h3 className="text-2xl font-semibold text-charcoal">
              {formCfg.successHeading ?? "Consultancy Request Received"}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {formCfg.successMessage ??
                "Thank you! Our consultancy team has received your service checklist and will connect with you shortly."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {waHref ? (
              <Button asChild variant="consultancy">
                <a href={waHref} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {formCfg.whatsappButtonLabel ??
                    "Send Selected Checklist on WhatsApp"}
                </a>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSubmittedResult(null);
                setValues({});
                onSyncSelectedCategories([]);
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Submit Another Request
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-surface border-indigo/15 shadow-sm">
      <CardContent className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {error ? <Alert variant="error">{error}</Alert> : null}

          {/* Honeypot field for spam bots */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            aria-label="Leave this field empty"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
          />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {fields.map((field) => {
              const colSpan =
                field.width === "half" ? "md:col-span-1" : "md:col-span-2";
              const fieldVal = getValue(field);

              if (field.type === "checkbox_group") {
                const options = resolveEffectiveFieldOptions(
                  field,
                  vendorCategories,
                  servicesList,
                );
                const selectedList = Array.isArray(fieldVal) ? fieldVal : [];

                return (
                  <div key={field.id} className={`${colSpan} space-y-2.5`}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <label className="text-sm font-semibold text-charcoal">
                        {field.label}
                        {field.required ? (
                          <span className="ml-1 text-locked">*</span>
                        ) : null}
                      </label>
                      {selectedList.length > 0 ? (
                        <span className="text-xs font-mono text-indigo">
                          {selectedList.length} selected
                        </span>
                      ) : null}
                    </div>
                    {field.helpText ? (
                      <p className="text-xs text-muted">{field.helpText}</p>
                    ) : null}

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {options.map((opt) => {
                        const checked = selectedList.includes(opt.label);
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                              checked
                                ? "border-indigo bg-indigo/5 ring-1 ring-indigo/25"
                                : "border-border-subtle bg-ivory/60 hover:border-champagne/60 hover:bg-champagne-soft/30"
                            }`}
                          >
                            <Checkbox
                              checked={checked}
                              onChange={() =>
                                toggleCheckboxOption(field, opt.label)
                              }
                              className="mt-0.5 shrink-0"
                            />
                            <span className="min-w-0 space-y-0.5">
                              <span className="block text-xs font-semibold text-charcoal leading-snug">
                                {opt.label}
                              </span>
                              {opt.description ? (
                                <span className="block text-xs text-muted leading-snug">
                                  {opt.description}
                                </span>
                              ) : null}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              if (field.type === "checkbox") {
                return (
                  <div key={field.id} className={colSpan}>
                    <label className="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-ivory/60 p-3.5 cursor-pointer hover:border-champagne/60">
                      <Checkbox
                        checked={fieldVal === true}
                        onChange={(e) => setValue(field, e.target.checked)}
                        className="mt-0.5 shrink-0"
                      />
                      <span className="space-y-0.5">
                        <span className="block text-sm font-medium text-charcoal">
                          {field.label}
                          {field.required ? (
                            <span className="ml-1 text-locked">*</span>
                          ) : null}
                        </span>
                        {field.helpText ? (
                          <span className="block text-xs text-muted">
                            {field.helpText}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  </div>
                );
              }

              if (field.type === "radio") {
                const options = resolveEffectiveFieldOptions(
                  field,
                  vendorCategories,
                  servicesList,
                );
                const selectedVal =
                  typeof fieldVal === "string" ? fieldVal : "";

                return (
                  <div key={field.id} className={`${colSpan} space-y-2`}>
                    <p className="text-sm font-semibold text-charcoal">
                      {field.label}
                      {field.required ? (
                        <span className="ml-1 text-locked">*</span>
                      ) : null}
                    </p>
                    {field.helpText ? (
                      <p className="text-xs text-muted">{field.helpText}</p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      {options.map((opt) => {
                        const active = selectedVal === opt.label;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setValue(field, opt.label)}
                            className={`rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? "border-indigo bg-indigo text-surface"
                                : "border-border-strong bg-surface text-charcoal hover:border-champagne"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              if (field.type === "select") {
                const options = resolveEffectiveFieldOptions(
                  field,
                  vendorCategories,
                  servicesList,
                );
                return (
                  <FormField
                    key={field.id}
                    label={field.label}
                    htmlFor={`cf-${field.id}`}
                    required={field.required}
                    hint={field.helpText}
                    className={colSpan}
                  >
                    <SelectField
                      id={`cf-${field.id}`}
                      value={typeof fieldVal === "string" ? fieldVal : ""}
                      placeholder={field.placeholder || "Select an option..."}
                      onValueChange={(next) => setValue(field, next)}
                      options={options.map((o) => ({
                        value: o.label,
                        label: o.label,
                      }))}
                    />
                  </FormField>
                );
              }

              if (field.type === "textarea") {
                return (
                  <FormField
                    key={field.id}
                    label={field.label}
                    htmlFor={`cf-${field.id}`}
                    required={field.required}
                    hint={field.helpText}
                    className={colSpan}
                  >
                    <Textarea
                      id={`cf-${field.id}`}
                      rows={3}
                      placeholder={field.placeholder}
                      value={typeof fieldVal === "string" ? fieldVal : ""}
                      onChange={(e) => setValue(field, e.target.value)}
                    />
                  </FormField>
                );
              }

              return (
                <FormField
                  key={field.id}
                  label={field.label}
                  htmlFor={`cf-${field.id}`}
                  required={field.required}
                  hint={field.helpText}
                  className={colSpan}
                >
                  <Input
                    id={`cf-${field.id}`}
                    type={field.type}
                    placeholder={field.placeholder}
                    value={typeof fieldVal === "string" ? fieldVal : ""}
                    onChange={(e) => setValue(field, e.target.value)}
                  />
                </FormField>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
            <p className="text-xs text-muted">
              Every service selection is logged directly for our consultancy
              team.
            </p>
            <TurnstileWidget />
            <Button
              type="submit"
              variant="consultancy"
              size="lg"
              isLoading={submitting}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {formCfg.submitLabel ?? "Submit Consultancy Request"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
