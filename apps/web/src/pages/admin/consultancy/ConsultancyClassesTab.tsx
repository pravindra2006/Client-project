import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { LiveClassDto, PackageDto } from "@devashish/shared";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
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

export function ConsultancyClassesTab({
  packages,
  liveClasses,
  onSaveEntity,
  onRemoveEntity,
}: {
  packages: PackageDto[];
  liveClasses: LiveClassDto[];
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onRemoveEntity: (entity: string, id: string, label: string) => Promise<void>;
}) {
  const [clsPkgId, setClsPkgId] = React.useState(packages[0]?.id ?? "");
  const [clsTitle, setClsTitle] = React.useState("");
  const [clsSlot, setClsSlot] = React.useState("");
  const [clsUrl, setClsUrl] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!clsPkgId && packages[0]) {
      setClsPkgId(packages[0].id);
    }
  }, [clsPkgId, packages]);

  async function scheduleSession() {
    setFormError(null);
    if (!clsSlot) {
      setFormError("Please pick a date and time for the live session.");
      return;
    }
    const parsedSlot = new Date(clsSlot);
    if (Number.isNaN(parsedSlot.getTime())) {
      setFormError("Please enter a valid date and time.");
      return;
    }

    const ok = await onSaveEntity(
      {
        entity: "live_class",
        packageId: clsPkgId,
        title: clsTitle.trim(),
        scheduledAt: parsedSlot.toISOString(),
        meetingUrl: clsUrl.trim(),
        status: "scheduled",
      },
      "Live session scheduled.",
    );
    if (ok) {
      setClsTitle("");
      setClsSlot("");
      setClsUrl("");
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Schedule Live Q&amp;A Workshop</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {formError ? <Alert variant="error">{formError}</Alert> : null}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <FormField label="For Membership Plan" htmlFor="cls-pkg">
              <SelectField
                id="cls-pkg"
                value={clsPkgId}
                onValueChange={setClsPkgId}
                options={packages.map((p) => ({ value: p.id, label: p.name }))}
              />
            </FormField>
            <FormField label="Workshop Topic / Title" htmlFor="cls-title">
              <Input
                id="cls-title"
                placeholder="e.g. Wholesale Vendor Negotiation Q&A"
                value={clsTitle}
                onChange={(e) => setClsTitle(e.target.value)}
              />
            </FormField>
            <FormField label="Date & Time" htmlFor="cls-slot">
              <Input
                id="cls-slot"
                type="datetime-local"
                value={clsSlot}
                onChange={(e) => setClsSlot(e.target.value)}
              />
            </FormField>
            <FormField label="Video Meeting Link" htmlFor="cls-url">
              <Input
                id="cls-url"
                placeholder="https://meet.google.com/..."
                value={clsUrl}
                onChange={(e) => setClsUrl(e.target.value)}
              />
            </FormField>
          </div>
          <Button
            variant="consultancy"
            disabled={!clsPkgId || !clsTitle.trim()}
            onClick={scheduleSession}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Schedule Session
          </Button>
        </CardContent>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Topic</TableHead>
            <TableHead>Date &amp; Time</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {liveClasses.map((cls) => (
            <TableRow key={cls.id}>
              <TableCell className="font-semibold">{cls.title}</TableCell>
              <TableCell className="font-mono text-xs">
                {formatDateTimeInr(cls.scheduledAt)}
              </TableCell>
              <TableCell>
                <StatusBadge status={cls.status} />
              </TableCell>
              <TableCell>
                <Button
                  variant="locked"
                  size="sm"
                  aria-label={`Delete live session ${cls.title}`}
                  onClick={() =>
                    void onRemoveEntity("live_class", cls.id, "Live session")
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
