import * as React from "react";
import { Download } from "lucide-react";
import type { AdminEnquiriesPayload, EnquiryStatus } from "@devashish/shared";
import {
  fetchAdminEnquiries,
  getAdminEnquiriesCsvUrl,
  updateAdminEnquiryStatus,
} from "@/api/admin";
import {
  Alert,
  Button,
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
import { useAsyncData } from "@/lib/api";
import { formatDateInr, getFriendlyErrorMessage } from "@/lib/utils";

const ENQUIRY_STATUS_OPTIONS: Array<{ value: EnquiryStatus; label: string }> = [
  { value: "new", label: "New Lead" },
  { value: "contacted", label: "Contacted" },
  { value: "quoted", label: "Quote Sent" },
  { value: "won", label: "Order Won" },
  { value: "lost", label: "Closed / Lost" },
];

const ENQUIRY_LABELS: Record<string, string> = {
  new: "New Lead",
  contacted: "Contacted",
  quoted: "Quote Sent",
  won: "Order Won",
  lost: "Closed / Lost",
};

export function AdminEnquiriesPage() {
  const [actionError, setActionError] = React.useState<string | null>(null);
  const { data, reload } = useAsyncData<AdminEnquiriesPayload>(
    () => fetchAdminEnquiries(),
    [],
    { enquiries: [] },
  );

  const enquiries = data?.enquiries ?? [];

  async function updateStatus(id: string, status: string) {
    setActionError(null);
    try {
      await updateAdminEnquiryStatus(id, status);
      await reload();
    } catch (err) {
      setActionError(
        getFriendlyErrorMessage(err, "Unable to update enquiry status."),
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales & Leads"
        title="Customer Bulk Enquiries"
        actions={
          <Button asChild variant="outline" size="sm">
            <a href={getAdminEnquiriesCsvUrl()}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download
              Leads (CSV)
            </a>
          </Button>
        }
      />
      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Business &amp; Buyer</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Received</TableHead>
            <TableHead>Stage</TableHead>
            <TableHead>Update Stage</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {enquiries.map((e) => (
            <TableRow key={e.id}>
              <TableCell>
                <p className="font-semibold text-charcoal">{e.companyName}</p>
                <p className="text-xs text-muted">
                  {e.name} &middot; {e.businessType}
                  {e.city ? ` (${e.city})` : ""}
                </p>
              </TableCell>
              <TableCell className="text-xs">
                <p>{e.phone}</p>
                <p className="text-muted">{e.email}</p>
              </TableCell>
              <TableCell className="text-xs text-muted whitespace-nowrap">
                {formatDateInr(e.createdAt)}
              </TableCell>
              <TableCell>
                <StatusBadge
                  status={e.status}
                  label={ENQUIRY_LABELS[e.status] ?? e.status}
                />
              </TableCell>
              <TableCell className="w-44">
                <SelectField
                  ariaLabel={`Status for ${e.companyName}`}
                  value={e.status}
                  onValueChange={(next) => updateStatus(e.id, next)}
                  options={ENQUIRY_STATUS_OPTIONS}
                  className="h-8 text-xs"
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
