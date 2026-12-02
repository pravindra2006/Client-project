import * as React from "react";
import type { AdminStudentsPayload } from "@devashish/shared";
import {
  fetchAdminStudents,
  grantAdminStudentEnrollment,
  updateAdminEnrollmentStatus,
} from "@/api/admin";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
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

const ACCESS_DURATION_OPTIONS = [
  { value: "30", label: "30 Days (1 Month)" },
  { value: "90", label: "90 Days (3 Months)" },
  { value: "180", label: "180 Days (6 Months)" },
  { value: "365", label: "365 Days (1 Year)" },
];

export function AdminStudentsPage() {
  const [data, setData] = React.useState<AdminStudentsPayload>({
    students: [],
    enrollments: [],
    packages: [],
  });
  const [userId, setUserId] = React.useState("");
  const [packageId, setPackageId] = React.useState("");
  const [validityDays, setValidityDays] = React.useState("365");
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [banner, setBanner] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const payload = await fetchAdminStudents();
      setData(payload);
      setUserId((prev) => prev || payload.students[0]?.id || "");
      setPackageId((prev) => prev || payload.packages[0]?.id || "");
    } catch (err) {
      setActionError(
        getFriendlyErrorMessage(err, "Unable to load member list."),
      );
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const studentById = React.useMemo(
    () => new Map(data.students.map((s) => [s.id, s])),
    [data.students],
  );
  const packageById = React.useMemo(
    () => new Map(data.packages.map((p) => [p.id, p])),
    [data.packages],
  );

  async function grantAccess() {
    setActionError(null);
    setBanner(null);
    try {
      await grantAdminStudentEnrollment({
        userId,
        packageId,
        validityDays: Number(validityDays) || 365,
      });
      setBanner("Membership access granted.");
      await load();
    } catch (err) {
      setActionError(
        getFriendlyErrorMessage(err, "Unable to grant membership access."),
      );
    }
  }

  async function toggleEnrollment(enrollmentId: string, currentStatus: string) {
    setActionError(null);
    setBanner(null);
    try {
      await updateAdminEnrollmentStatus(
        enrollmentId,
        currentStatus === "active" ? "revoked" : "active",
      );
      setBanner(
        currentStatus === "active"
          ? "Member access paused."
          : "Member access activated.",
      );
      await load();
    } catch (err) {
      setActionError(
        getFriendlyErrorMessage(err, "Unable to update membership status."),
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Consultancy Memberships"
        title="Member Accounts & Access"
      />
      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      {banner ? <Alert variant="success">{banner}</Alert> : null}

      <Card>
        <CardHeader>
          <CardTitle>Grant Membership Manually</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-4 items-end">
          <FormField label="Select Member" htmlFor="st-user">
            <SelectField
              id="st-user"
              value={userId}
              onValueChange={setUserId}
              options={data.students.map((s) => ({
                value: s.id,
                label: s.name ? `${s.name} (${s.email})` : s.email,
              }))}
            />
          </FormField>
          <FormField label="Select Membership Plan" htmlFor="st-pkg">
            <SelectField
              id="st-pkg"
              value={packageId}
              onValueChange={setPackageId}
              options={data.packages.map((p) => ({
                value: p.id,
                label: p.name,
              }))}
            />
          </FormField>
          <FormField label="Access Duration" htmlFor="st-days">
            <SelectField
              id="st-days"
              value={validityDays}
              onValueChange={setValidityDays}
              options={ACCESS_DURATION_OPTIONS}
            />
          </FormField>
          <Button
            variant="primary"
            disabled={!userId || !packageId}
            onClick={grantAccess}
          >
            Grant Access
          </Button>
        </CardContent>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead>Valid Until</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.enrollments.map((enr) => {
            const member = studentById.get(enr.userId);
            const planName =
              enr.package?.name ??
              packageById.get(enr.packageId)?.name ??
              "Membership Plan";
            return (
              <TableRow key={enr.id}>
                <TableCell>
                  <p className="font-semibold text-charcoal">
                    {member?.name || "Registered Member"}
                  </p>
                  <p className="text-xs text-muted">{member?.email ?? "—"}</p>
                </TableCell>
                <TableCell className="text-sm">{planName}</TableCell>
                <TableCell className="text-xs text-muted">
                  {enr.expiresAt ? formatDateInr(enr.expiresAt) : "Lifetime"}
                </TableCell>
                <TableCell>
                  <StatusBadge
                    status={enr.status}
                    label={
                      enr.status === "active"
                        ? "Active"
                        : enr.status === "revoked"
                          ? "Paused"
                          : "Expired"
                    }
                  />
                </TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void toggleEnrollment(enr.id, enr.status)}
                  >
                    {enr.status === "active" ? "Pause Access" : "Activate"}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
