import * as React from "react";
import {
  Link,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  LayoutDashboard,
  Lock,
  LogOut,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Video,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardSkeletonGrid,
  CardTitle,
  EmptyState,
  FormField,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";

interface StudentMeData {
  user: { id: string; email: string; name: string; phone?: string | null };
  unlocked: boolean;
  activeEnrollments: Array<{
    id: string;
    expiresAt: string | null;
    package: { name: string };
  }>;
  unlockedModuleCount: number;
  totalConsultationCredits: number;
  earliestExpiry: string | null;
  totalLessons: number;
  completedLessonsCount: number;
  payments: Array<{
    id: string;
    razorpayOrderId: string;
    razorpayPaymentId: string | null;
    amountPaise: number;
    status: string;
    createdAt: string;
  }>;
}

export function StudentDashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [me, setMe] = React.useState<StudentMeData | null>(null);
  const [status, setStatus] = React.useState<"loading" | "authed" | "unauthed">(
    "loading",
  );

  const loadMe = React.useCallback(async () => {
    try {
      const res = await apiFetch<StudentMeData>("/api/student/me");
      setMe(res.data);
      setStatus("authed");
    } catch {
      setStatus("unauthed");
    }
  }, []);

  React.useEffect(() => {
    void loadMe();
  }, [loadMe]);

  if (status === "loading") {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <CardSkeletonGrid count={3} />
      </div>
    );
  }

  if (status === "unauthed" || !me) {
    return (
      <Navigate
        to={`/consultancy/login?next=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  const navLinks = [
    {
      href: "/consultancy/dashboard",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      href: "/consultancy/dashboard/learning",
      label: "Learning Modules",
      icon: BookOpen,
    },
    {
      href: "/consultancy/dashboard/classes",
      label: "Live Classes",
      icon: Video,
    },
    {
      href: "/consultancy/dashboard/bookings",
      label: "1-on-1 Bookings",
      icon: CalendarClock,
    },
    {
      href: "/consultancy/dashboard/suppliers",
      label: "Supplier Directory",
      icon: Truck,
    },
    {
      href: "/consultancy/dashboard/downloads",
      label: "Resource Library",
      icon: Download,
    },
    {
      href: "/consultancy/dashboard/payments",
      label: "Payments",
      icon: CreditCard,
    },
  ];

  async function handleLogout() {
    await authClient.signOut();
    navigate("/consultancy/login");
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
      <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-border-subtle bg-surface p-5 space-y-6">
        <div className="space-y-2 border-b border-border-subtle pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Student Portal
          </p>
          <p className="font-serif text-lg font-semibold truncate">
            {me.user.name || me.user.email}
          </p>
          {me.unlocked ? (
            <Badge variant="indigo">
              <ShieldCheck className="h-3 w-3" />
              {me.activeEnrollments[0]?.package.name ?? "Active Package"}
            </Badge>
          ) : (
            <Badge variant="locked">
              <Lock className="h-3 w-3" />
              Payment Locked
            </Badge>
          )}
        </div>

        <nav className="space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/consultancy/dashboard"
                ? location.pathname === item.href
                : location.pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-indigo text-surface"
                    : "text-charcoal hover:bg-champagne-soft",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {!me.unlocked &&
                item.href !== "/consultancy/dashboard/payments" ? (
                  <Lock className="h-3.5 w-3.5 opacity-70" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={handleLogout}
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </Button>
      </aside>

      <div className="flex-1 p-6 sm:p-8">
        <Outlet context={{ me, reloadMe: loadMe }} />
      </div>
    </div>
  );
}

function LockedGate({ title }: { title: string }) {
  return (
    <Card className="border-locked/30 bg-locked-soft/60">
      <CardContent className="p-8 text-center space-y-4 max-w-2xl mx-auto">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface text-locked shadow-xs">
          <Lock className="h-7 w-7" />
        </div>
        <Badge variant="locked">
          <ShieldAlert className="h-3.5 w-3.5" />
          Access Locked — Active Enrollment Required
        </Badge>
        <h2 className="font-serif text-2xl font-semibold">{title}</h2>
        <p className="text-sm text-charcoal/80">
          Complete a consultancy package payment via Razorpay to unlock lessons,
          60s signed PDF/video downloads, supplier contacts, and live classes.
        </p>
        <Button asChild variant="consultancy" size="lg">
          <Link to="/consultancy/packages">Unlock via Package Payment</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function StudentOverviewPage() {
  const { me } = useOutletContext<{ me: StudentMeData }>();
  if (!me.unlocked)
    return <LockedGate title="Unlock Your Consultancy Portal" />;

  const pct =
    me.totalLessons > 0
      ? Math.round((me.completedLessonsCount / me.totalLessons) * 100)
      : 0;

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-3xl font-semibold">Learning Overview</h1>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase text-muted">Course Progress</p>
            <p className="font-mono text-2xl font-bold">{pct}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase text-muted">Access Expiry</p>
            <p className="font-mono text-lg font-bold">
              {me.earliestExpiry
                ? new Date(me.earliestExpiry).toLocaleDateString("en-IN")
                : "Lifetime"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs uppercase text-muted">1-on-1 Credits</p>
            <p className="font-mono text-2xl font-bold">
              {me.totalConsultationCredits}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function StudentLearningPage() {
  const { me } = useOutletContext<{ me: StudentMeData }>();
  const [modules, setModules] = React.useState<
    Array<{
      id: string;
      moduleNumber: number;
      title: string;
      summary: string | null;
      lessons: Array<{ id: string; title: string; isCompleted: boolean }>;
    }>
  >([]);
  const [locked, setLocked] = React.useState(!me.unlocked);

  React.useEffect(() => {
    if (!me.unlocked) return;
    apiFetch<{ modules: typeof modules }>("/api/lms/modules")
      .then((res) => setModules(res.data.modules))
      .catch(() => setLocked(true));
  }, [me.unlocked]);

  if (locked || !me.unlocked) {
    return <LockedGate title="Modules & Lessons Locked" />;
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Consultancy Curriculum
      </h1>
      {modules.map((m) => (
        <Card key={m.id}>
          <CardHeader className="bg-champagne-soft/40 border-b border-border-subtle">
            <Badge variant="indigo">Module 0{m.moduleNumber}</Badge>
            <CardTitle>{m.title}</CardTitle>
          </CardHeader>
          <CardContent className="p-4 divide-y divide-border-subtle">
            {m.lessons.map((l) => (
              <Link
                key={l.id}
                to={`/consultancy/dashboard/learning/${l.id}`}
                className="flex items-center justify-between py-3 hover:bg-champagne-soft/50 px-2 rounded"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  {l.isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-success" />
                  ) : (
                    <PlayCircle className="h-4 w-4 text-indigo" />
                  )}
                  {l.title}
                </span>
                <span className="text-xs font-semibold text-indigo">
                  Open &rarr;
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function StudentLessonViewerPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { me } = useOutletContext<{ me: StudentMeData }>();
  const [lesson, setLesson] = React.useState<{
    id: string;
    title: string;
    contentMd: string | null;
    signedVideoUrl: string | null;
    isCompleted: boolean;
    resources: Array<{ id: string; title: string; resourceType: string }>;
  } | null>(null);
  const [watermark, setWatermark] = React.useState("");
  const [locked, setLocked] = React.useState(!me.unlocked);

  React.useEffect(() => {
    if (!me.unlocked || !lessonId) return;
    apiFetch<{ lesson: typeof lesson; watermarkIdentity: string }>(
      `/api/lms/lessons/${lessonId}`,
    )
      .then((res) => {
        setLesson(res.data.lesson);
        setWatermark(res.data.watermarkIdentity);
      })
      .catch(() => setLocked(true));
  }, [me.unlocked, lessonId]);

  if (locked || !me.unlocked)
    return <LockedGate title="Lesson Content Locked" />;
  if (!lesson) return <CardSkeletonGrid count={1} />;

  async function downloadResource(resourceId: string) {
    const res = await apiFetch<{ signedUrl: string }>(
      `/api/lms/resources/${resourceId}/signed-url`,
    );
    window.open(res.data.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/consultancy/dashboard/learning"
          className="text-sm font-medium text-indigo hover:underline"
        >
          &larr; Back to Curriculum
        </Link>
        <Button
          variant={lesson.isCompleted ? "secondary" : "consultancy"}
          size="sm"
          onClick={async () => {
            await apiFetch("/api/lms/progress", {
              method: "POST",
              body: JSON.stringify({
                lessonId: lesson.id,
                isCompleted: !lesson.isCompleted,
              }),
            });
            setLesson((prev) =>
              prev ? { ...prev, isCompleted: !prev.isCompleted } : prev,
            );
          }}
        >
          {lesson.isCompleted ? "Completed" : "Mark Complete"}
        </Button>
      </div>

      <h1 className="font-serif text-3xl font-semibold">{lesson.title}</h1>

      {lesson.signedVideoUrl ? (
        <div className="relative overflow-hidden rounded-lg bg-charcoal">
          <video
            src={lesson.signedVideoUrl}
            controls
            controlsList="nodownload"
            className="aspect-video w-full"
          />
          <div className="pointer-events-none absolute right-3 top-3 rounded bg-charcoal/70 px-2 py-1 font-mono text-[10px] text-surface/80">
            Licensed: {watermark}
          </div>
        </div>
      ) : null}

      {lesson.contentMd ? (
        <Card>
          <CardContent className="p-6 text-sm whitespace-pre-line">
            {lesson.contentMd}
          </CardContent>
        </Card>
      ) : null}

      {lesson.resources.length > 0 ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            <h2 className="font-serif text-xl font-semibold">
              Private Downloads (60s Signed URL)
            </h2>
            {lesson.resources.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between border-t border-border-subtle pt-3"
              >
                <span className="text-sm font-medium">{r.title}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadResource(r.id)}
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export function StudentClassesPage() {
  const { me } = useOutletContext<{ me: StudentMeData }>();
  const [classes, setClasses] = React.useState<
    Array<{
      id: string;
      title: string;
      scheduledAt: string;
      meetingUrl: string;
      status: string;
    }>
  >([]);

  React.useEffect(() => {
    if (!me.unlocked) return;
    apiFetch<{ classes: typeof classes }>("/api/lms/classes")
      .then((res) => setClasses(res.data.classes))
      .catch(() => {});
  }, [me.unlocked]);

  if (!me.unlocked) return <LockedGate title="Live Classes Locked" />;

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">Live Classes</h1>
      {classes.length === 0 ? (
        <EmptyState
          title="No live classes scheduled"
          description="Upcoming workshops will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {classes.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-5 space-y-2">
                <Badge variant="indigo">{c.status}</Badge>
                <h2 className="font-serif text-xl font-semibold">{c.title}</h2>
                <Button asChild variant="consultancy" size="sm">
                  <a
                    href={c.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Join Class
                  </a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentBookingsPage() {
  const { me } = useOutletContext<{ me: StudentMeData }>();
  const [bookings, setBookings] = React.useState<
    Array<{ id: string; topic: string; slotAt: string; status: string }>
  >([]);
  const [remaining, setRemaining] = React.useState(0);
  const [slot, setSlot] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const loadBookings = React.useCallback(() => {
    if (!me.unlocked) return;
    apiFetch<{ bookings: typeof bookings; remainingCredits: number }>(
      "/api/lms/bookings",
    )
      .then((res) => {
        setBookings(res.data.bookings);
        setRemaining(res.data.remainingCredits);
      })
      .catch(() => {});
  }, [me.unlocked]);

  React.useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  if (!me.unlocked || !me.activeEnrollments[0]) {
    return <LockedGate title="1-on-1 Consultations Locked" />;
  }

  const enrollmentId = me.activeEnrollments[0].id;

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        1-on-1 Consultation Bookings
      </h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6 space-y-4">
            <p className="font-mono text-xs text-indigo">
              {remaining} Credits Remaining
            </p>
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
              onClick={async () => {
                await apiFetch("/api/lms/bookings", {
                  method: "POST",
                  body: JSON.stringify({
                    enrollmentId,
                    slotAt: new Date(slot).toISOString(),
                    topic,
                    notes,
                  }),
                });
                loadBookings();
              }}
            >
              Request Slot
            </Button>
          </CardContent>
        </Card>
        <div className="space-y-3">
          {bookings.map((b) => (
            <Card key={b.id}>
              <CardContent className="p-4">
                <Badge variant="default">{b.status}</Badge>
                <p className="font-semibold text-sm mt-1">{b.topic}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function StudentSuppliersPage() {
  const { me } = useOutletContext<{ me: StudentMeData }>();
  const [suppliers, setSuppliers] = React.useState<
    Array<{
      id: string;
      supplierName: string;
      category: string;
      city: string | null;
      phone: string | null;
    }>
  >([]);

  React.useEffect(() => {
    if (!me.unlocked) return;
    apiFetch<{ suppliers: typeof suppliers }>("/api/lms/suppliers")
      .then((res) => setSuppliers(res.data.suppliers))
      .catch(() => {});
  }, [me.unlocked]);

  if (!me.unlocked) return <LockedGate title="Supplier Directory Locked" />;

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Protected Supplier Directory
      </h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Supplier</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>City</TableHead>
            <TableHead>Phone</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {suppliers.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="font-semibold">{s.supplierName}</TableCell>
              <TableCell>{s.category}</TableCell>
              <TableCell>{s.city ?? "-"}</TableCell>
              <TableCell className="font-mono text-xs">
                {s.phone ?? "-"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function StudentDownloadsPage() {
  const { me } = useOutletContext<{ me: StudentMeData }>();
  const [resources, setResources] = React.useState<
    Array<{ id: string; title: string; resourceType: string }>
  >([]);

  React.useEffect(() => {
    if (!me.unlocked) return;
    apiFetch<{ resources: typeof resources }>("/api/lms/downloads")
      .then((res) => setResources(res.data.resources))
      .catch(() => {});
  }, [me.unlocked]);

  if (!me.unlocked) return <LockedGate title="Resource Library Locked" />;

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Signed-URL Resource Library
      </h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Resource</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {resources.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.title}</TableCell>
              <TableCell className="uppercase text-xs">
                {r.resourceType}
              </TableCell>
              <TableCell>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const res = await apiFetch<{ signedUrl: string }>(
                      `/api/lms/resources/${r.id}/signed-url`,
                    );
                    window.open(
                      res.data.signedUrl,
                      "_blank",
                      "noopener,noreferrer",
                    );
                  }}
                >
                  Download (60s Link)
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function StudentPaymentsPage() {
  const { me } = useOutletContext<{ me: StudentMeData }>();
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
                ₹{(p.amountPaise / 100).toLocaleString("en-IN")}
              </TableCell>
              <TableCell>
                <Badge variant={p.status === "captured" ? "success" : "locked"}>
                  {p.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
