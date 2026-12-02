import {
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { useStudentPortalContext } from "@/lib/state";
import { formatInr } from "@/lib/utils";

export function StudentPaymentsPage() {
  const { me } = useStudentPortalContext();
  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Payments &amp; Invoices
      </h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {me.payments.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-mono text-xs">
                {p.razorpayOrderId}
              </TableCell>
              <TableCell className="font-mono">
                {formatInr(p.amountPaise / 100)}
              </TableCell>
              <TableCell>
                <StatusBadge status={p.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
