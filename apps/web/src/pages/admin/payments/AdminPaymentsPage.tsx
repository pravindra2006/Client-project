import * as React from "react";
import type { AdminPaymentsPayload } from "@devashish/shared";
import { fetchAdminPayments, refundAdminPayment } from "@/api/admin";
import {
  Alert,
  Button,
  PageHeader,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import {
  formatDateTimeInr,
  formatInr,
  getFriendlyErrorMessage,
} from "@/lib/utils";

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  created: "Pending Checkout",
  authorized: "Authorized",
  captured: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export function AdminPaymentsPage() {
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [confirmId, setConfirmId] = React.useState<string | null>(null);
  const [banner, setBanner] = React.useState<string | null>(null);
  const { data, reload } = useAsyncData<AdminPaymentsPayload>(
    () => fetchAdminPayments(),
    [],
    { payments: [], webhookEvents: [] },
  );

  const payments = data?.payments ?? [];
  const webhookEvents = data?.webhookEvents ?? [];

  async function refundPayment(paymentId: string) {
    setActionError(null);
    setBanner(null);
    try {
      await refundAdminPayment(paymentId);
      setConfirmId(null);
      setBanner("Refund processed and membership access paused.");
      await reload();
    } catch (err) {
      setActionError(
        getFriendlyErrorMessage(err, "Unable to process refund right now."),
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Billing & Orders"
        title="Customer Payments & Refunds"
      />
      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      {banner ? <Alert variant="success">{banner}</Alert> : null}
      <Tabs defaultValue="payments">
        <TabsList>
          <TabsTrigger value="payments">
            Transactions ({payments.length})
          </TabsTrigger>
          <TabsTrigger value="webhooks">
            Gateway Events ({webhookEvents.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="payments">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order Reference</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-xs">
                    {p.razorpayOrderId}
                  </TableCell>
                  <TableCell className="text-xs text-muted">
                    {formatDateTimeInr(p.createdAt)}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {formatInr(p.amountPaise / 100)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={p.status}
                      label={PAYMENT_STATUS_LABELS[p.status] ?? p.status}
                    />
                  </TableCell>
                  <TableCell>
                    {p.status === "captured" &&
                    p.amountPaise > 0 &&
                    !p.razorpayOrderId.startsWith("free_") ? (
                      confirmId === p.id ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            variant="locked"
                            size="sm"
                            onClick={() => void refundPayment(p.id)}
                          >
                            Confirm Refund
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setConfirmId(p.id)}
                        >
                          Issue Refund
                        </Button>
                      )
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="webhooks">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event Reference</TableHead>
                <TableHead>Event Type</TableHead>
                <TableHead>Received</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {webhookEvents.map((w) => (
                <TableRow key={w.id}>
                  <TableCell className="font-mono text-xs">
                    {w.eventId}
                  </TableCell>
                  <TableCell>{w.eventType}</TableCell>
                  <TableCell className="text-xs text-muted">
                    {formatDateTimeInr(w.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  );
}
