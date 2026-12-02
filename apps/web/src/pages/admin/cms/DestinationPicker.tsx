import { FormField, Input, SelectField } from "@/components/ui";
import { SITE_PAGE_PRESETS } from "./cms-presets";

const CUSTOM_URL_VALUE = "__custom_url__";

export function DestinationPicker({
  id,
  label,
  value,
  onChange,
  onSelectLabel,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (href: string) => void;
  onSelectLabel?: (label: string) => void;
}) {
  const isPreset = SITE_PAGE_PRESETS.some((p) => p.value === value);
  const selectValue = isPreset ? value : CUSTOM_URL_VALUE;

  return (
    <div className="space-y-2">
      <FormField label={label} htmlFor={id}>
        <SelectField
          id={id}
          value={selectValue}
          onValueChange={(next) => {
            if (next === CUSTOM_URL_VALUE) {
              if (isPreset) onChange("");
              return;
            }
            onChange(next);
            if (onSelectLabel) {
              const matched = SITE_PAGE_PRESETS.find((p) => p.value === next);
              if (matched) {
                onSelectLabel(matched.label.replace(/\s*\([^)]*\)$/, ""));
              }
            }
          }}
          options={[
            ...SITE_PAGE_PRESETS,
            {
              value: CUSTOM_URL_VALUE,
              label: "Custom page or external link...",
            },
          ]}
        />
      </FormField>
      {selectValue === CUSTOM_URL_VALUE ? (
        <Input
          aria-label={`${label} custom link`}
          placeholder="/page-name or https://..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : null}
    </div>
  );
}
