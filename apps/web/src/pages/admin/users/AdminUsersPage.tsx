import * as React from "react";
import type {
  AdminUsersPayload,
  UserRole,
  UserStatus,
} from "@devashish/shared";
import { fetchAdminUsers, updateAdminUserRoleStatus } from "@/api/admin";
import {
  Alert,
  Badge,
  PageHeader,
  SelectField,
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
import { formatDateTimeInr, getFriendlyErrorMessage } from "@/lib/utils";

const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: "student", label: "Member / Subscriber" },
  { value: "admin", label: "Staff Admin" },
  { value: "super_admin", label: "Super Admin" },
];

const STATUS_OPTIONS: Array<{ value: UserStatus; label: string }> = [
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];

const ROLE_LABELS: Record<string, string> = {
  student: "Member",
  admin: "Staff Admin",
  super_admin: "Super Admin",
};

export function AdminUsersPage() {
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [banner, setBanner] = React.useState<string | null>(null);
  const { data, reload } = useAsyncData<AdminUsersPayload>(
    () => fetchAdminUsers(),
    [],
    { users: [], activityLogs: [] },
  );

  const users = data?.users ?? [];
  const activityLogs = data?.activityLogs ?? [];

  async function updateUserRole(userId: string, role: string, status: string) {
    setActionError(null);
    setBanner(null);
    try {
      await updateAdminUserRoleStatus({ userId, role, status });
      setBanner("Account permissions updated.");
      await reload();
    } catch (err) {
      setActionError(
        getFriendlyErrorMessage(err, "Unable to update account settings."),
      );
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Accounts & Permissions"
        title="Team & User Accounts"
      />
      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      {banner ? <Alert variant="success">{banner}</Alert> : null}

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Accounts ({users.length})</TabsTrigger>
          <TabsTrigger value="logs">
            Recent Activity ({activityLogs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Current Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Change Role</TableHead>
                <TableHead>Account Access</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <p className="font-semibold text-charcoal">{u.name}</p>
                    <p className="text-xs text-muted">{u.email}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="default">
                      {ROLE_LABELS[u.role] ?? u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={u.status}
                      label={u.status === "active" ? "Active" : "Suspended"}
                    />
                  </TableCell>
                  <TableCell className="w-48">
                    <SelectField
                      ariaLabel={`Role for ${u.email}`}
                      value={u.role}
                      onValueChange={(nextRole) =>
                        void updateUserRole(u.id, nextRole, u.status)
                      }
                      options={ROLE_OPTIONS}
                      className="h-8 text-xs"
                    />
                  </TableCell>
                  <TableCell className="w-36">
                    <SelectField
                      ariaLabel={`Status for ${u.email}`}
                      value={u.status}
                      onValueChange={(nextStatus) =>
                        void updateUserRole(u.id, u.role, nextStatus)
                      }
                      options={STATUS_OPTIONS}
                      className="h-8 text-xs"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="logs">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date &amp; Time</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Area</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activityLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs text-muted">
                    {formatDateTimeInr(log.createdAt)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="default">
                      {log.action.replace(/_/g, " ").toLowerCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted capitalize">
                    {log.entityType.replace(/_/g, " ")}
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
