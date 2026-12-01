import * as React from "react";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BookOpenCheck,
  CreditCard,
  FileEdit,
  Inbox,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { loginSchema, type LoginInput } from "@devashish/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardSkeletonGrid,
  CardTitle,
  FormField,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const { error } = await authClient.signIn.email({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setServerError(error.message ?? "Invalid administrator credentials.");
      return;
    }

    try {
      await apiFetch("/api/admin/overview");
      navigate("/admin");
    } catch {
      await authClient.signOut();
      setServerError(
        "Access denied. This portal is restricted to authorized administrators.",
      );
    }
  }

  return (
    <div className="min-h-screen bg-ivory px-4 py-12 flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2 bg-charcoal text-surface rounded-t-lg">
          <div className="flex items-center justify-between">
            <Badge variant="champagne">Central Admin RBAC</Badge>
            <ShieldAlert className="h-4 w-4 text-champagne-soft" />
          </div>
          <CardTitle className="text-2xl text-surface">
            Administrator Sign In
          </CardTitle>
          <CardDescription className="text-surface/75">
            Restricted access for CMS, B2B CRM, and Consultancy Operations.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-4">
          {serverError ? (
            <div
              role="alert"
              className="rounded-md border border-locked/30 bg-locked-soft px-3.5 py-2.5 text-xs font-medium text-locked"
            >
              {serverError}
            </div>
          ) : null}
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <FormField
              label="Email"
              htmlFor="a-email"
              required
              error={form.formState.errors.email?.message}
            >
              <Input id="a-email" type="email" {...form.register("email")} />
            </FormField>
            <FormField
              label="Password"
              htmlFor="a-pass"
              required
              error={form.formState.errors.password?.message}
            >
              <Input
                id="a-pass"
                type="password"
                {...form.register("password")}
              />
            </FormField>
            <Button
              type="submit"
              variant="secondary"
              className="w-full"
              isLoading={form.formState.isSubmitting}
            >
              Authenticate to Admin Portal
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

const ADMIN_NAV = [
  { href: "/admin", label: "Executive KPIs", icon: LayoutDashboard },
  { href: "/admin/cms", label: "Website CMS", icon: FileEdit },
  { href: "/admin/products", label: "Products & Catalog", icon: Package },
  { href: "/admin/enquiries", label: "B2B Enquiry CRM", icon: Inbox },
  {
    href: "/admin/consultancy",
    label: "Consultancy & Directory",
    icon: BookOpenCheck,
  },
  { href: "/admin/students", label: "B2B Members & Access", icon: Users },
  { href: "/admin/payments", label: "Payments & Webhooks", icon: CreditCard },
  { href: "/admin/users", label: "RBAC & Audit Logs", icon: ShieldCheck },
];

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [guard, setGuard] = React.useState<
    "loading" | "ok" | "unauth" | "forbidden"
  >("loading");

  React.useEffect(() => {
    apiFetch("/api/admin/overview")
      .then(() => setGuard("ok"))
      .catch((err: unknown) => {
        const status =
          err && typeof err === "object" && "status" in err
            ? Number((err as { status: number }).status)
            : 401;
        setGuard(status === 403 ? "forbidden" : "unauth");
      });
  }, []);

  if (guard === "loading") {
    return (
      <div className="p-10">
        <CardSkeletonGrid count={4} />
      </div>
    );
  }
  if (guard === "unauth") return <Navigate to="/admin/login" replace />;
  if (guard === "forbidden") return <Navigate to="/" replace />;

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-ivory text-charcoal">
      <aside className="w-full lg:w-64 shrink-0 bg-charcoal text-surface p-5 space-y-6">
        <div className="space-y-1 border-b border-surface/15 pb-4">
          <Badge variant="champagne">Admin RBAC</Badge>
          <p className="font-serif text-lg font-semibold">Central Operations</p>
        </div>
        <nav className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? location.pathname === "/admin"
                : location.pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-champagne text-surface"
                    : "text-surface/80 hover:bg-surface/10",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Button
          variant="outline"
          size="sm"
          className="w-full border-surface/30 bg-transparent text-surface hover:bg-surface hover:text-charcoal"
          onClick={async () => {
            await authClient.signOut();
            navigate("/admin/login");
          }}
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </Button>
      </aside>
      <main className="flex-1 p-6 sm:p-8 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}

export function AdminExecutivePage() {
  const [data, setData] = React.useState<{
    totalProducts: number;
    newEnquiries: number;
    activePaidStudents: number;
    monthlyRevenueInr: number;
    upcomingLiveClasses: number;
    recentLogs: Array<{
      id: string;
      action: string;
      entityType: string;
      entityId: string | null;
      createdAt: string;
    }>;
  } | null>(null);

  React.useEffect(() => {
    apiFetch<typeof data>("/api/admin/overview")
      .then((res) => setData(res.data))
      .catch(() => {});
  }, []);

  if (!data) return <CardSkeletonGrid count={4} />;

  const kpis = [
    { label: "Total Products", value: String(data.totalProducts) },
    { label: "New B2B Enquiries", value: String(data.newEnquiries) },
    { label: "Active Paid Members", value: String(data.activePaidStudents) },
    {
      label: "Monthly Revenue",
      value: `₹${data.monthlyRevenueInr.toLocaleString("en-IN")}`,
    },
    {
      label: "Upcoming Advisory Sessions",
      value: String(data.upcomingLiveClasses),
    },
  ];

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-3xl font-semibold">
        Executive KPI Dashboard
      </h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardContent className="p-5">
              <p className="text-xs uppercase text-muted">{k.label}</p>
              <p className="font-mono text-2xl font-bold mt-1">{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Timestamp</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Entity</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.recentLogs.map((l) => (
            <TableRow key={l.id}>
              <TableCell className="font-mono text-xs">
                {new Date(l.createdAt).toLocaleString("en-IN")}
              </TableCell>
              <TableCell>
                <Badge variant="default">{l.action}</Badge>
              </TableCell>
              <TableCell className="font-mono text-xs">
                {l.entityType}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
