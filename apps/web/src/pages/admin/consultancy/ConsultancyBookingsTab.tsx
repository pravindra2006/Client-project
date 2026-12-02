import type { ConsultationBookingDto } from "@devashish/shared";
import {
  SelectField,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { formatDateTimeInr } from "@/lib/utils";
import { BOOKING_STATUS_OPTIONS } from "./consultancy-presets";

const BOOKING_LABELS: Record<string, string> = {
  pending: "Pending Review",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function ConsultancyBookingsTab({
  bookings,
  onSaveEntity,
}: {
  bookings: ConsultationBookingDto[];
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Topic</TableHead>
          <TableHead>Requested Slot</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Update Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bookings.map((b) => (
          <TableRow key={b.id}>
            <TableCell className="font-semibold">{b.topic}</TableCell>
            <TableCell className="font-mono text-xs">
              {formatDateTimeInr(b.slotAt)}
            </TableCell>
            <TableCell>
              <StatusBadge
                status={b.status}
                label={BOOKING_LABELS[b.status] ?? b.status}
              />
            </TableCell>
            <TableCell className="w-44">
              <SelectField
                ariaLabel={`Status for ${b.topic}`}
                value={b.status}
                onValueChange={(nextStatus) =>
                  void onSaveEntity(
                    {
                      entity: "booking_status",
                      id: b.id,
                      status: nextStatus,
                    },
                    "Call status updated.",
                  )
                }
                options={BOOKING_STATUS_OPTIONS}
                className="h-8 text-xs"
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
