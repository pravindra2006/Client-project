import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MessageCircle, Send, Trash2 } from "lucide-react";
import {
  buildWhatsAppLink,
  enquiryFormSchema,
  type EnquiryFormInput,
} from "@devashish/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Textarea,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { useQuoteBasket } from "@/lib/quote-basket";

const BUSINESS_TYPES = [
  "Agarbatti Manufacturer",
  "Dhoop & Cone Manufacturer",
  "Soap & Cosmetics",
  "Phenyl & Floor Cleaner",
  "Room Freshener & Diffuser",
  "Holi / Gulaal Manufacturer",
  "Wholesale Fragrance Distributor",
  "Other B2B Buyer",
] as const;

export function BulkEnquiryForm({
  sourcePage = "/enquiry",
  whatsappNumber,
}: {
  sourcePage?: string;
  whatsappNumber?: string | null;
}) {
  const { items, removeItem, updateItemQuantity, clearBasket } =
    useQuoteBasket();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = React.useState<string | null>(null);
  const [submittedItems, setSubmittedItems] = React.useState(items);

  const form = useForm<EnquiryFormInput>({
    resolver: zodResolver(enquiryFormSchema),
    defaultValues: {
      name: "",
      companyName: "",
      businessType: "Agarbatti Manufacturer",
      email: "",
      phone: "",
      whatsapp: "",
      city: "",
      quantityReq: "",
      message: "",
      sourcePage,
      products: [],
      website: "",
    },
  });

  async function onSubmit(values: EnquiryFormInput) {
    setSubmitError(null);
    const snapshot = [...items];

    try {
      const { data } = await apiFetch<{ referenceCode: string }>(
        "/api/enquiries",
        {
          method: "POST",
          body: JSON.stringify({
            ...values,
            sourcePage,
            products: snapshot.map((i) => ({
              productId: i.productId,
              name: i.name,
              sku: i.sku,
              moq: i.moq,
              packaging: i.packaging ?? "",
              quantity: i.quantity,
            })),
          }),
        },
      );
      setSubmittedItems(snapshot);
      setSubmittedRef(data.referenceCode);
      clearBasket();
      form.reset();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to submit B2B enquiry.",
      );
    }
  }

  if (submittedRef) {
    const waUrl = buildWhatsAppLink(whatsappNumber, {
      items: submittedItems.map((i) => ({
        name: i.name,
        sku: i.sku,
        moq: i.moq,
        quantity: i.quantity,
      })),
      customMessage: `Reference: ${submittedRef}`,
    });

    return (
      <Card className="border-success/40 bg-success-soft/40">
        <CardContent className="p-8 space-y-4">
          <div className="flex items-center gap-3 text-success">
            <CheckCircle2 className="h-7 w-7 shrink-0" />
            <div>
              <h2 className="font-serif text-2xl font-semibold text-charcoal">
                Bulk Quotation Request Received
              </h2>
              <p className="font-mono text-xs text-muted">
                Reference Code: {submittedRef}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {waUrl ? (
              <Button asChild variant="primary" size="sm">
                <a href={waUrl} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  Fast-Track via WhatsApp
                </a>
              </Button>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSubmittedRef(null)}
            >
              Submit Another Enquiry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Request B2B Bulk Quotation</CardTitle>
        <CardDescription>
          Submit your Quote Basket items, estimated monthly volume, and delivery
          city.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {items.length > 0 ? (
          <div className="rounded-lg border border-border-subtle bg-champagne-soft/50 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-champagne">
                Selected Quote Basket Items
              </span>
              <Badge variant="champagne">{items.length}</Badge>
            </div>
            {items.map((item) => (
              <div
                key={item.productId}
                className="flex flex-wrap items-center justify-between gap-2 rounded bg-surface px-3 py-2 text-xs border border-border-subtle"
              >
                <div>
                  <p className="font-semibold">{item.name}</p>
                  <p className="font-mono text-[11px] text-muted">
                    SKU: {item.sku}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    value={item.quantity}
                    onChange={(e) =>
                      updateItemQuantity(item.productId, e.target.value)
                    }
                    className="h-8 w-28 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="text-muted hover:text-locked cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {submitError ? (
          <div
            role="alert"
            className="rounded-md border border-locked/30 bg-locked-soft px-4 py-3 text-xs font-medium text-locked"
          >
            {submitError}
          </div>
        ) : null}

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="sr-only" aria-hidden="true">
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              {...form.register("website")}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Full Name"
              htmlFor="enq-name"
              required
              error={form.formState.errors.name?.message}
            >
              <Input
                id="enq-name"
                hasError={Boolean(form.formState.errors.name)}
                {...form.register("name")}
              />
            </FormField>
            <FormField
              label="Company / Factory Name"
              htmlFor="enq-company"
              required
              error={form.formState.errors.companyName?.message}
            >
              <Input
                id="enq-company"
                hasError={Boolean(form.formState.errors.companyName)}
                {...form.register("companyName")}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label="Business Type"
              htmlFor="enq-type"
              required
              error={form.formState.errors.businessType?.message}
            >
              <select
                id="enq-type"
                className="flex h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm"
                {...form.register("businessType")}
              >
                {BUSINESS_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="City / State" htmlFor="enq-city">
              <Input id="enq-city" {...form.register("city")} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              label="Business Email"
              htmlFor="enq-email"
              required
              error={form.formState.errors.email?.message}
            >
              <Input
                id="enq-email"
                type="email"
                hasError={Boolean(form.formState.errors.email)}
                {...form.register("email")}
              />
            </FormField>
            <FormField
              label="Phone"
              htmlFor="enq-phone"
              required
              error={form.formState.errors.phone?.message}
            >
              <Input
                id="enq-phone"
                type="tel"
                hasError={Boolean(form.formState.errors.phone)}
                {...form.register("phone")}
              />
            </FormField>
            <FormField label="WhatsApp" htmlFor="enq-wa">
              <Input id="enq-wa" type="tel" {...form.register("whatsapp")} />
            </FormField>
          </div>

          <FormField label="Estimated Bulk Quantity" htmlFor="enq-qty">
            <Input
              id="enq-qty"
              placeholder="e.g., 100 kg monthly"
              {...form.register("quantityReq")}
            />
          </FormField>

          <FormField label="Formulation Requirements" htmlFor="enq-msg">
            <Textarea id="enq-msg" {...form.register("message")} />
          </FormField>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={form.formState.isSubmitting}
          >
            <Send className="h-4 w-4" />
            Submit Bulk Enquiry
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
