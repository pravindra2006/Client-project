import * as React from "react";
import {
  createLmsBooking,
  fetchLmsBookings,
  type LmsBookingsPayload,
} from "@/api/lms";
import {
  Alert,
  Button,
  Card,
  CardContent,
  FormField,
  Input,
  StatusBadge,
  Textarea,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { useStudentPortalContext } from "@/lib/state";
import { formatDateTimeInr } from "@/lib/utils";
import { LockedGate } from "../components";

export function StudentBookingsPage() {
  const { me, reloadMe } = useStudentPortalContext();
  const [slot, setSlot] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const { data, reload } = useAsyncData<LmsBookingsPayload>(
    () =>
      me.unlocked
        ? fetchLmsBookings()
        : Promise.resolve({ bookings: [], remainingCredits: 0 }),
    [me.unlocked],
    { bookings: [], remainingCredits: 0 },
  );

  if (!me.unlocked || !me.activeEnrollments[0]) {
    return <LockedGate title="1-on-1 Consultations Locked" />;
  }

  const enrollmentId = me.activeEnrollments[0].id;
  const bookings = data?.bookings ?? [];
  const remaining = data?.remainingCredits ?? 0;

  async function handleRequestSlot() {
    setSubmitError(null);
    if (!slot) {
      setSubmitError("Please select a preferred date and time slot.");
      return;
    }
    const parsedDate = new Date(slot);
    if (Number.isNaN(parsedDate.getTime())) {
      setSubmitError("Please select a valid date and time.");
      return;
    }
    if (topic.trim().length < 5) {
      setSubmitError(
        "Please enter a consultation topic (at least 5 characters).",
      );
      return;
    }

    setSubmitting(true);
    try {
      await createLmsBooking({
        enrollmentId,
        slotAt: parsedDate.toISOString(),
        topic: topic.trim(),
        notes: notes.trim() || undefined,
      });
      setSlot("");
      setTopic("");
      setNotes("");
      await Promise.all([reload(), reloadMe()]);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Failed to submit booking request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">1-on-1 Consultation Bookings</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6 space-y-4">
            <p className="font-mono text-xs text-indigo">
              {remaining} Credits Remaining
            </p>
            {submitError ? <Alert variant="error">{submitError}</Alert> : null}
            <FormField label="Preferred Slot" htmlFor="b-slot" required>
              <Input
                id="b-slot"
                type="datetime-local"
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
              />
            </FormField>
            <FormField label="Topic" htmlFor="b-topic" required>
              <Input
                id="b-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </FormField>
            <FormField label="Notes" htmlFor="b-notes">
              <Textarea
                id="b-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FormField>
            <Button
              variant="consultancy"
              disabled={remaining <= 0}
              isLoading={submitting}
              onClick={handleRequestSlot}
            >
              Request Slot
            </Button>
          </CardContent>
        </Card>
        <div className="space-y-3">
          {bookings.map((b) => (
            <Card key={b.id} className="card-hover-lift">
              <CardContent className="p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={b.status} />
                  <span className="text-xs text-muted">
                    {formatDateTimeInr(b.slotAt)}
                  </span>
                </div>
                <p className="font-semibold text-sm pt-1">{b.topic}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
