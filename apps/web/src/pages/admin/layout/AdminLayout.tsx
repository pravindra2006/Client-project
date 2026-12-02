import * as React from "react";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  BookOpenCheck,
  CreditCard,
  FileEdit,
  GraduationCap,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Users,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  CardSkeletonGrid,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui";
import { fetchAdminOverview } from "@/api/admin";
import { ApiClientError } from "@/lib/api";
import { authClient } from "@/lib/auth";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard Overview", icon: LayoutDashboard },
  { href: "/admin/cms", label: "Website Content", icon: FileEdit },
  { href: "/admin/products", label: "Products & Rate Sheet", icon: Package },
  { href: "/admin/enquiries", label: "Customer Enquiries", icon: Inbox },
  {
    href: "/admin/consultancy",
    label: "Consultancy & Vendors",
    icon: BookOpenCheck,
  },
  { href: "/admin/students", label: "Members & Access", icon: GraduationCap },
  { href: "/admin/payments", label: "Payments & Refunds", icon: CreditCard },
  { href: "/admin/users", label: "Users & Logins", icon: Users },
];

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [guard, setGuard] = React.useState<
    "loading" | "ok" | "unauth" | "forbidden"
  >("loading");
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetchAdminOverview()
      .then(() => {
        if (active) setGuard("ok");
      })
      .catch((err: unknown) => {
        if (!active) return;
        const status = err instanceof ApiClientError ? err.status : 401;
        setGuard(status === 403 ? "forbidden" : "unauth");
      });
    return () => {
      active = false;
    };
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

  function renderNavBody(onNavigate?: () => void) {
    return (
      <div className="flex flex-col h-full space-y-6">
        <div className="space-y-1 border-b border-surface/15 pb-4">
          <Badge variant="champagne">Management Portal</Badge>
          <p className="font-serif text-lg font-semibold">Central Operations</p>
        </div>
        <nav className="flex-1 space-y-1" aria-label="Admin navigation">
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
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-champagne text-surface"
                    : "text-surface/80 hover:bg-surface/10",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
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
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-ivory text-charcoal">
      <div className="flex items-center justify-between bg-charcoal px-4 py-3 text-surface lg:hidden">
        <span className="font-serif text-lg font-semibold">
          Central Operations
        </span>
        <Button
          variant="outline"
          size="sm"
          className="border-surface/30 bg-transparent text-surface hover:bg-surface hover:text-charcoal"
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          Admin Menu
        </Button>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="bg-charcoal text-surface border-surface/15 p-5 lg:hidden"
          aria-describedby={undefined}
        >
          <div className="flex items-center justify-between pb-2">
            <SheetTitle className="text-surface text-lg">Admin Menu</SheetTitle>
            <SheetClose asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close admin menu"
                className="h-8 w-8 text-surface hover:bg-surface/10"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetClose>
          </div>
          {renderNavBody(() => setMobileOpen(false))}
        </SheetContent>
      </Sheet>

      <aside className="hidden lg:block lg:w-64 shrink-0 bg-charcoal text-surface p-5">
        {renderNavBody()}
      </aside>
      <main className="flex-1 p-6 sm:p-8 overflow-x-hidden min-w-0">
        <Outlet />
      </main>
    </div>
  );
}
