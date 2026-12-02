import * as React from "react";
import type {
  AdminUsersPayload,
  UserRole,
  UserStatus,
} from "@devashish/shared";
import { fetchAdminUsers, updateAdminUserRoleStatus } from "@/api/admin";
import { GoogleGlyph } from "@/components/auth/GoogleSignInButton";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  PageHeader,
  SelectField,
  StatCard,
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
  { value: "student", label: "Member" },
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

const METHOD_OPTIONS = [
  { value: "all", label: "All sign-in methods" },
  { value: "google", label: "Google only" },
  { value: "email", label: "Email & password only" },
  { value: "mixed", label: "Google + Email" },
];

const EMPTY_PAYLOAD: AdminUsersPayload = {
  users: [],
  activityLogs: [],
  stats: {
    totalUsers: 0,
    googleUsers: 0,
    emailUsers: 0,
    onlineNow: 0,
    activeMembers: 0,
    suspendedUsers: 0,
  },
};

function SignInBadge({
  method,
  providers,
}: {
  method: AdminUsersPayload["users"][number]["signInMethod"];
  providers: string[];
}) {
  if (method === "google") {
    return (
      <Badge variant="indigo" className="gap-1.5">
        <GoogleGlyph className="h-3 w-3" />
        Google
      </Badge>
    );
  }
  if (method === "mixed") {
    return <Badge variant="champagne">Google + Email</Badge>;
  }
  return (
    <Badge variant="outline">
      {providers.length === 0 ? "Not signed in yet" : "Email & password"}
    </Badge>
  );
}

export function AdminUsersPage() {
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [banner, setBanner] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [methodFilter, setMethodFilter] = React.useState("all");
  const { data, loading, error, reload } = useAsyncData<AdminUsersPayload>(
    () => fetchAdminUsers(),
    [],
    EMPTY_PAYLOAD,
  );

  const users = data?.users ?? EMPTY_PAYLOAD.users;
  const stats = data?.stats ?? EMPTY_PAYLOAD.stats;
  const activityLogs = data?.activityLogs ?? EMPTY_PAYLOAD.activityLogs;

  const visibleUsers = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesMethod =
        methodFilter === "all" || user.signInMethod === methodFilter;
      if (!matchesMethod) return false;
      if (!query) return true;
      return [user.name, user.email, user.phone, user.companyName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [users, search, methodFilter]);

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
        title="Users & Logins"
        description="Har account jo site pe register ya sign-in hua hai — Google aur email dono, last login ke saath."
        actions={
          <Button variant="outline" size="sm" onClick={() => void reload()}>
            Refresh
          </Button>
        }
      />

      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      {banner ? <Alert variant="success">{banner}</Alert> : null}
      {loading ? null : error ? (
        <ErrorState
          title="Unable to load users"
          description={error}
          onRetry={() => void reload()}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total accounts" value={stats.totalUsers} />
        <StatCard
          label="Google sign-ins"
          value={stats.googleUsers}
          tone="indigo"
        />
        <StatCard
          label="Email & password"
          value={stats.emailUsers}
          tone="champagne"
        />
        <StatCard
          label="Online now"
          value={stats.onlineNow}
          tone="success"
          helper={`${stats.activeMembers} active · ${stats.suspendedUsers} suspended`}
        />
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
          <TabsTrigger value="logs">
            Recent Activity ({activityLogs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email, phone or company…"
                  aria-label="Search users"
                  className="sm:max-w-sm"
                />
                <SelectField
                  ariaLabel="Filter by sign-in method"
                  value={methodFilter}
                  onValueChange={setMethodFilter}
                  options={METHOD_OPTIONS}
                  className="sm:w-56"
                />
                <p className="text-xs text-muted sm:ml-auto">
                  Showing {visibleUsers.length} of {users.length}
                </p>
              </div>

              {visibleUsers.length === 0 ? (
                <EmptyState
                  title="No users found"
                  description={
                    users.length === 0
                      ? "Jaise hi koi site pe register ya Google se sign-in karega, uski entry yahan aa jayegi."
                      : "Search ya filter change karke dobara try karo."
                  }
                />
              ) : (
                <Table className="min-w-[1040px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Sign-in method</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Activity</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleUsers.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-champagne-soft text-xs font-semibold uppercase text-charcoal">
                              {(user.name || user.email).slice(0, 2)}
                            </span>
                            <div>
                              <p className="font-semibold text-charcoal">
                                {user.name || "Unnamed user"}
                              </p>
                              <p className="text-xs text-muted">{user.email}</p>
                              {user.emailVerified ? (
                                <p className="text-[10px] font-medium uppercase tracking-wide text-success">
                                  Verified email
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted">
                          <p>{user.phone || "—"}</p>
                          <p>{user.companyName || "—"}</p>
                        </TableCell>
                        <TableCell>
                          <SignInBadge
                            method={user.signInMethod}
                            providers={user.providers}
                          />
                        </TableCell>
                        <TableCell className="w-44 min-w-[9.5rem]">
                          <div className="space-y-1.5">
                            <Badge variant="default">
                              {ROLE_LABELS[user.role] ?? user.role}
                            </Badge>
                            <SelectField
                              ariaLabel={`Role for ${user.email}`}
                              value={user.role}
                              onValueChange={(nextRole) =>
                                void updateUserRole(
                                  user.id,
                                  nextRole,
                                  user.status,
                                )
                              }
                              options={ROLE_OPTIONS}
                              className="h-8 w-full min-w-[8rem] text-xs"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="w-36 min-w-[8rem]">
                          <div className="space-y-1.5">
                            <StatusBadge
                              status={user.status}
                              label={
                                user.status === "active"
                                  ? "Active"
                                  : "Suspended"
                              }
                            />
                            <SelectField
                              ariaLabel={`Status for ${user.email}`}
                              value={user.status}
                              onValueChange={(nextStatus) =>
                                void updateUserRole(
                                  user.id,
                                  user.role,
                                  nextStatus,
                                )
                              }
                              options={STATUS_OPTIONS}
                              className="h-8 w-full min-w-[8rem] text-xs"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted">
                          <p>Joined {formatDateTimeInr(user.createdAt)}</p>
                          {user.lastLoginAt ? (
                            <p className="flex items-center gap-1.5">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  user.isOnline ? "bg-success" : "bg-muted/50"
                                }`}
                                aria-hidden="true"
                              />
                              {user.isOnline ? "Online" : "Offline"} ·{" "}
                              {formatDateTimeInr(user.lastLoginAt)}
                            </p>
                          ) : (
                            <p>Never logged in</p>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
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
