import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { Copy, MailCheck, Send, TicketPercent, Trash2 } from "lucide-react";
import type { AdminCouponsPayload, CouponDto } from "@devashish/shared";
import {
  createAdminCoupon,
  deleteAdminCoupon,
  emailAdminCoupon,
  fetchAdminCoupons,
  runAdminPlanReminders,
  setAdminCouponActive,
} from "@/api/admin";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  Input,
  PageHeader,
  SelectField,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { formatDateInr, getFriendlyErrorMessage } from "@/lib/utils";

const ANY = "";

const VALIDITY_OPTIONS = [
  { value: "7", label: "7 days" },
  { value: "15", label: "15 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "none", label: "No expiry" },
];

function describeDiscount(
  c: Pick<CouponDto, "discountType" | "discountValue">,
) {
  return c.discountType === "flat"
    ? `₹${c.discountValue.toLocaleString("en-IN")} off`
    : `${c.discountValue}% off`;
}

function couponState(c: CouponDto): { status: string; label: string } {
  if (!c.isActive) return { status: "revoked", label: "Disabled" };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) {
    return { status: "expired", label: "Expired" };
  }
  if (c.redemptionCount >= c.maxRedemptions) {
    return { status: "completed", label: "Used" };
  }
  return { status: "active", label: "Active" };
}

export function AdminCouponsPage() {
  const [searchParams] = useSearchParams();
  const [data, setData] = React.useState<AdminCouponsPayload>({
    coupons: [],
    users: [],
    packages: [],
  });
  const [error, setError] = React.useState<string | null>(null);
  const [banner, setBanner] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);

  // Form state
  const [onlyNoPlan, setOnlyNoPlan] = React.useState(true);
  const [userId, setUserId] = React.useState(searchParams.get("userId") ?? ANY);
  const [packageId, setPackageId] = React.useState(ANY);
  const [discountType, setDiscountType] = React.useState<"percent" | "flat">(
    "percent",
  );
  const [discountValue, setDiscountValue] = React.useState("10");
  const [maxRedemptions, setMaxRedemptions] = React.useState("1");
  const [validity, setValidity] = React.useState("15");
  const [code, setCode] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [sendEmail, setSendEmail] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      setData(await fetchAdminCoupons());
    } catch (err) {
      setError(getFriendlyErrorMessage(err, "Unable to load coupons."));
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const noPlanUsers = data.users.filter((u) => !u.hasPlan);
  const remindedCount = noPlanUsers.filter((u) => u.planReminderSentAt).length;
  const visibleUsers = onlyNoPlan ? noPlanUsers : data.users;
  // Keep a preselected user (e.g. from ?userId=) visible even if they have a plan.
  const selectedUser = data.users.find((u) => u.id === userId);
  const userOptions = [
    { value: ANY, label: "Anyone (public code)" },
    ...(selectedUser && !visibleUsers.includes(selectedUser)
      ? [selectedUser]
      : []
    )
      .concat(visibleUsers)
      .map((u) => ({
        value: u.id,
        label: `${u.name || u.email} (${u.email})${u.hasPlan ? "" : " · no plan"}`,
      })),
  ];

  async function wrap(key: string, fn: () => Promise<string | null>) {
    setBusy(key);
    setError(null);
    setBanner(null);
    try {
      const msg = await fn();
      if (msg) setBanner(msg);
      await load();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, "Action failed. Please retry."));
    } finally {
      setBusy(null);
    }
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(discountValue);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a discount value greater than 0.");
      return;
    }
    if (discountType === "percent" && value > 100) {
      setError("Percent discount cannot be more than 100.");
      return;
    }
    void wrap("create", async () => {
      const res = await createAdminCoupon({
        code: code.trim() || undefined,
        description: description.trim() || undefined,
        discountType,
        discountValue: value,
        assignedUserId: userId || null,
        packageId: packageId || null,
        maxRedemptions: Math.max(1, Number(maxRedemptions) || 1),
        validForDays: validity === "none" ? null : Number(validity),
        sendEmail: Boolean(userId) && sendEmail,
      });
      setCode("");
      setDescription("");
      if (res.emailError) {
        setError(res.emailError);
        return `Coupon ${res.coupon.code} created.`;
      }
      return res.coupon.emailSentAt
        ? `Coupon ${res.coupon.code} created and emailed to ${res.coupon.assignedUserEmail}.`
        : `Coupon ${res.coupon.code} created.`;
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Consultancy Sales"
        title="Coupons & Plan Reminders"
        description="Give a discount code to a specific user, and track the automatic reminder email sent to people who signed up but haven't bought a plan."
      />
      {error ? <Alert variant="error">{error}</Alert> : null}
      {banner ? <Alert variant="success">{banner}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Automatic “no plan yet” reminder</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1 text-sm text-muted">
            <p>
              Every day at 10:00 AM IST, users who signed up 2+ days ago and
              haven't purchased a plan get one reminder email.
            </p>
            <p>
              <strong className="text-charcoal">{noPlanUsers.length}</strong>{" "}
              users without a plan ·{" "}
              <strong className="text-charcoal">{remindedCount}</strong> already
              reminded
            </p>
          </div>
          <Button
            variant="outline"
            isLoading={busy === "reminders"}
            onClick={() =>
              void wrap("reminders", async () => {
                const r = await runAdminPlanReminders();
                if (r.skipped > 0 && r.sent === 0) {
                  return `Found ${r.candidates} user(s) due, but email service is not configured yet.`;
                }
                return `Reminder run done — ${r.sent} sent, ${r.failed} failed (${r.candidates} due).`;
              })
            }
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Run reminders now
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Create coupon</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4"
          >
            <FormField
              label="Give to user"
              htmlFor="cp-user"
              className="md:col-span-2"
              hint="Locked to this user's account. Leave as “Anyone” for a public code."
            >
              <SelectField
                id="cp-user"
                value={userId}
                onValueChange={setUserId}
                options={userOptions}
              />
            </FormField>
            <div className="flex items-center gap-2 md:col-span-2 md:pt-7">
              <Checkbox
                id="cp-only-no-plan"
                checked={onlyNoPlan}
                onChange={(e) => setOnlyNoPlan(e.target.checked)}
              />
              <label
                htmlFor="cp-only-no-plan"
                className="text-sm text-charcoal"
              >
                Only show users without a plan
              </label>
            </div>

            <FormField label="Valid on plan" htmlFor="cp-pkg">
              <SelectField
                id="cp-pkg"
                value={packageId}
                onValueChange={setPackageId}
                options={[
                  { value: ANY, label: "Any plan" },
                  ...data.packages.map((p) => ({
                    value: p.id,
                    label: `${p.name} (₹${p.priceInr.toLocaleString("en-IN")})`,
                  })),
                ]}
              />
            </FormField>
            <FormField label="Discount type" htmlFor="cp-type">
              <SelectField
                id="cp-type"
                value={discountType}
                onValueChange={(v) => setDiscountType(v as "percent" | "flat")}
                options={[
                  { value: "percent", label: "Percentage (%)" },
                  { value: "flat", label: "Flat amount (₹)" },
                ]}
              />
            </FormField>
            <FormField
              label={discountType === "percent" ? "Discount %" : "Discount ₹"}
              htmlFor="cp-value"
              hint={discountType === "percent" ? "100 = plan free" : undefined}
            >
              <Input
                id="cp-value"
                type="number"
                min={1}
                max={discountType === "percent" ? 100 : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Valid for" htmlFor="cp-validity">
              <SelectField
                id="cp-validity"
                value={validity}
                onValueChange={setValidity}
                options={VALIDITY_OPTIONS}
              />
            </FormField>

            <FormField label="Max uses" htmlFor="cp-max">
              <Input
                id="cp-max"
                type="number"
                min={1}
                value={maxRedemptions}
                onChange={(e) => setMaxRedemptions(e.target.value)}
              />
            </FormField>
            <FormField
              label="Code (optional)"
              htmlFor="cp-code"
              hint="Auto-generated if left blank"
            >
              <Input
                id="cp-code"
                value={code}
                placeholder="e.g. WELCOME20"
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </FormField>
            <FormField
              label="Internal note (optional)"
              htmlFor="cp-desc"
              className="md:col-span-2"
            >
              <Input
                id="cp-desc"
                value={description}
                placeholder="e.g. Follow-up after call"
                onChange={(e) => setDescription(e.target.value)}
              />
            </FormField>

            <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2 lg:col-span-4">
              <label className="flex items-center gap-2 text-sm text-charcoal">
                <Checkbox
                  checked={Boolean(userId) && sendEmail}
                  disabled={!userId}
                  onChange={(e) => setSendEmail(e.target.checked)}
                />
                Email the coupon to the user
              </label>
              <Button
                type="submit"
                variant="primary"
                isLoading={busy === "create"}
              >
                <TicketPercent className="h-4 w-4" aria-hidden="true" />
                Create coupon
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead>Discount</TableHead>
            <TableHead>Uses</TableHead>
            <TableHead>Expires</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.coupons.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="text-center text-sm text-muted">
                No coupons yet.
              </TableCell>
            </TableRow>
          ) : null}
          {data.coupons.map((c) => {
            const state = couponState(c);
            return (
              <TableRow key={c.id}>
                <TableCell>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-charcoal hover:underline"
                    title="Copy code"
                    onClick={() => {
                      void navigator.clipboard?.writeText(c.code);
                      setBanner(`Copied ${c.code}`);
                    }}
                  >
                    {c.code}
                    <Copy
                      className="h-3.5 w-3.5 text-muted"
                      aria-hidden="true"
                    />
                  </button>
                  {c.description ? (
                    <p className="text-xs text-muted">{c.description}</p>
                  ) : null}
                </TableCell>
                <TableCell>
                  {c.assignedUserEmail ? (
                    <>
                      <p className="text-sm font-medium text-charcoal">
                        {c.assignedUserName || "—"}
                      </p>
                      <p className="text-xs text-muted">
                        {c.assignedUserEmail}
                      </p>
                    </>
                  ) : (
                    <Badge variant="outline">Anyone</Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm">
                  {c.packageName ?? "Any plan"}
                </TableCell>
                <TableCell className="text-sm font-medium">
                  {describeDiscount(c)}
                </TableCell>
                <TableCell className="text-sm">
                  {c.redemptionCount}/{c.maxRedemptions}
                </TableCell>
                <TableCell className="text-xs text-muted">
                  {c.expiresAt ? formatDateInr(c.expiresAt) : "Never"}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    <StatusBadge status={state.status} label={state.label} />
                    {c.emailSentAt ? (
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <MailCheck className="h-3 w-3" aria-hidden="true" />
                        Emailed
                      </span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    {c.assignedUserId && !c.emailSentAt ? (
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={busy === `email:${c.id}`}
                        disabled={busy !== null}
                        onClick={() =>
                          void wrap(`email:${c.id}`, async () => {
                            await emailAdminCoupon(c.id);
                            return `Coupon emailed to ${c.assignedUserEmail}.`;
                          })
                        }
                      >
                        Email
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={busy === `toggle:${c.id}`}
                      onClick={() =>
                        void wrap(`toggle:${c.id}`, async () => {
                          await setAdminCouponActive(c.id, !c.isActive);
                          return c.isActive
                            ? `Coupon ${c.code} disabled.`
                            : `Coupon ${c.code} enabled.`;
                        })
                      }
                    >
                      {c.isActive ? "Disable" : "Enable"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Delete ${c.code}`}
                      isLoading={busy === `delete:${c.id}`}
                      onClick={() => {
                        if (!window.confirm(`Delete coupon ${c.code}?`)) return;
                        void wrap(`delete:${c.id}`, async () => {
                          await deleteAdminCoupon(c.id);
                          return `Coupon ${c.code} deleted.`;
                        });
                      }}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
