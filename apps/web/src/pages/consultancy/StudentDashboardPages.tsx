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
  AtSign,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Phone,
  PlayCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Video,
  Youtube,
} from "lucide-react";
import {
  toCsv,
  type ConsultancyConfigSettings,
  type VendorDirectoryItemDto,
} from "@devashish/shared";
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
  const parentCtx = useOutletContext<{
    consultancyConfig?: ConsultancyConfigSettings;
  } | null>();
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
      label: "Subscription Overview",
      icon: LayoutDashboard,
    },
    {
      href: "/consultancy/dashboard/suppliers",
      label: "City Vendor Directory",
      icon: Truck,
    },
    {
      href: "/consultancy/dashboard/learning",
      label: "Business Blueprints",
      icon: BookOpen,
    },
    {
      href: "/consultancy/dashboard/classes",
      label: "Live Q&A Sessions",
      icon: Video,
    },
    {
      href: "/consultancy/dashboard/bookings",
      label: "1-on-1 Advisory Calls",
      icon: CalendarClock,
    },
    {
      href: "/consultancy/dashboard/downloads",
      label: "Resource Library",
      icon: Download,
    },
    {
      href: "/consultancy/dashboard/payments",
      label: "Subscription Billing",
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
            B2B Partner Portal
          </p>
          <p className="font-serif text-lg font-semibold truncate">
            {me.user.name || me.user.email}
          </p>
          {me.unlocked ? (
            <Badge variant="indigo">
              <ShieldCheck className="h-3 w-3" />
              {me.activeEnrollments[0]?.package.name ?? "Active Membership"}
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
        <Outlet
          context={{
            me,
            reloadMe: loadMe,
            consultancyConfig: parentCtx?.consultancyConfig ?? {},
          }}
        />
      </div>
    </div>
  );
}

function LockedGate({
  title,
  config,
}: {
  title: string;
  config?: ConsultancyConfigSettings;
}) {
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
        <h2 className="font-serif text-2xl font-semibold">
          {config?.portalLockedTitle || title}
        </h2>
        <p className="text-sm text-charcoal/80">
          {config?.portalLockedDescription ??
            "Subscribe via Razorpay to unlock city-wise verified top vendors (Perfumes, Bamboo Sticks, Premix, Packaging, Machinery), direct WhatsApp & phone contacts, official Instagram/YouTube handles, and 1-on-1 business advisory calls."}
        </p>
        <Button asChild variant="consultancy" size="lg">
          <Link to="/consultancy/packages">
            {config?.portalLockedCtaLabel ?? "Unlock via Subscription Plan"}
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function StudentOverviewPage() {
  const { me, consultancyConfig } = useOutletContext<{
    me: StudentMeData;
    consultancyConfig?: ConsultancyConfigSettings;
  }>();
  if (!me.unlocked)
    return (
      <LockedGate
        title="Subscribe to Unlock City Vendors & Social Handles"
        config={consultancyConfig}
      />
    );

  const pct =
    me.totalLessons > 0
      ? Math.round((me.completedLessonsCount / me.totalLessons) * 100)
      : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo">
            Active Subscription
          </p>
          <h1 className="font-serif text-3xl font-semibold">
            {consultancyConfig?.portalWelcomeHeading ??
              "Subscriber Directory Overview"}
          </h1>
        </div>
        <Button asChild variant="consultancy">
          <Link to="/consultancy/dashboard/suppliers">
            Open City Vendor Directory
          </Link>
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card className="card-hover-lift">
          <CardContent className="p-5">
            <p className="text-xs uppercase text-muted">Blueprints Completed</p>
            <p className="font-mono text-2xl font-bold">{pct}%</p>
          </CardContent>
        </Card>
        <Card className="card-hover-lift">
          <CardContent className="p-5">
            <p className="text-xs uppercase text-muted">
              Subscription Validity
            </p>
            <p className="font-mono text-lg font-bold">
              {me.earliestExpiry
                ? new Date(me.earliestExpiry).toLocaleDateString("en-IN")
                : "Active"}
            </p>
          </CardContent>
        </Card>
        <Card className="card-hover-lift">
          <CardContent className="p-5">
            <p className="text-xs uppercase text-muted">
              1-on-1 Advisory Credits
            </p>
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
  const { me, consultancyConfig } = useOutletContext<{
    me: StudentMeData;
    consultancyConfig?: ConsultancyConfigSettings;
  }>();
  const [suppliers, setSuppliers] = React.useState<VendorDirectoryItemDto[]>(
    [],
  );
  const [cityFilter, setCityFilter] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [search, setSearch] = React.useState("");

  React.useEffect(() => {
    if (!me.unlocked) return;
    apiFetch<{ suppliers: VendorDirectoryItemDto[] }>("/api/lms/suppliers")
      .then((res) => setSuppliers(res.data.suppliers))
      .catch(() => {});
  }, [me.unlocked]);

  if (!me.unlocked) {
    return (
      <LockedGate
        title="City-Wise Top Vendor Directory & Social Handles Locked"
        config={consultancyConfig}
      />
    );
  }

  const cities = Array.from(
    new Set(
      suppliers.map((s) => s.city).filter((x): x is string => Boolean(x)),
    ),
  ).sort();
  const categories = Array.from(
    new Set(suppliers.map((s) => s.category)),
  ).sort();

  const filtered = suppliers.filter((s) => {
    if (cityFilter && s.city !== cityFilter) return false;
    if (categoryFilter && s.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.supplierName.toLowerCase().includes(q) ||
        (s.city ?? "").toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.supplySpecialty ?? "").toLowerCase().includes(q) ||
        (s.instagramHandle ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  function downloadCsv() {
    const csv = toCsv(
      [
        "Vendor Name",
        "Category",
        "City",
        "State",
        "Contact Person",
        "Phone",
        "WhatsApp",
        "Instagram",
        "YouTube",
        "Website",
        "Specialty",
        "MOQ & Notes",
      ],
      filtered.map((v) => [
        v.supplierName,
        v.category,
        v.city,
        v.state,
        v.contactPerson,
        v.phone,
        v.whatsappNumber,
        v.instagramHandle,
        v.youtubeHandle,
        v.websiteUrl,
        v.supplySpecialty,
        v.moqNotes,
      ]),
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "devashish-verified-vendors.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo">
            Unlocked Subscriber Access
          </p>
          <h1 className="font-serif text-3xl font-semibold">
            City-Wise Verified Vendors &amp; Social Handles
          </h1>
        </div>
        {consultancyConfig?.enableCsvExport !== false ? (
          <Button variant="outline" size="sm" onClick={downloadCsv}>
            <Download className="h-4 w-4" />
            Export Directory CSV ({filtered.length})
          </Button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-border-subtle bg-surface p-4 md:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor, city, or @handle..."
            className="pl-9"
          />
        </div>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-10 rounded-md border border-border-strong bg-surface px-3 text-sm"
        >
          <option value="">All Cities ({cities.length})</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 rounded-md border border-border-strong bg-surface px-3 text-sm"
        >
          <option value="">
            All Business Categories ({categories.length})
          </option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No verified vendors match this filter"
          description="Try selecting All Cities or clearing search."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((s) => {
            const igHandle = s.instagramHandle?.replace(/^@/, "");
            const ytHandle = s.youtubeHandle?.replace(/^@/, "");
            const waClean = (s.whatsappNumber || s.phone || "").replace(
              /\D/g,
              "",
            );
            return (
              <Card key={s.id} className="card-hover-lift bg-surface">
                <CardContent className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="indigo">
                      <MapPin className="h-3 w-3" />
                      {s.city ?? "India"}
                      {s.state ? `, ${s.state}` : ""}
                    </Badge>
                    <Badge variant="success">
                      <ShieldCheck className="h-3 w-3" />
                      Verified Vendor
                    </Badge>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-champagne">
                      {s.category}
                    </p>
                    <h2 className="font-serif text-xl font-semibold text-charcoal">
                      {s.supplierName}
                    </h2>
                    {s.contactPerson ? (
                      <p className="text-xs text-muted">
                        Contact: <strong>{s.contactPerson}</strong>
                      </p>
                    ) : null}
                  </div>

                  {s.supplySpecialty ? (
                    <p className="text-xs text-charcoal leading-relaxed">
                      {s.supplySpecialty}
                    </p>
                  ) : null}

                  {s.moqNotes ? (
                    <p className="rounded bg-ivory px-2.5 py-1.5 font-mono text-[11px] text-muted">
                      {s.moqNotes}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-border-subtle">
                    {s.phone ? (
                      <Button asChild variant="outline" size="sm">
                        <a href={`tel:${s.phone}`}>
                          <Phone className="h-3.5 w-3.5 text-indigo" />
                          {s.phone}
                        </a>
                      </Button>
                    ) : null}
                    {waClean ? (
                      <Button asChild variant="consultancy" size="sm">
                        <a
                          href={`https://wa.me/${waClean}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      </Button>
                    ) : null}
                    {igHandle ? (
                      <Button asChild variant="outline" size="sm">
                        <a
                          href={`https://instagram.com/${igHandle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <AtSign className="h-3.5 w-3.5 text-champagne" />
                          {igHandle}
                        </a>
                      </Button>
                    ) : null}
                    {ytHandle ? (
                      <Button asChild variant="outline" size="sm">
                        <a
                          href={`https://youtube.com/@${ytHandle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Youtube className="h-3.5 w-3.5 text-locked" />@
                          {ytHandle}
                        </a>
                      </Button>
                    ) : null}
                    {s.websiteUrl ? (
                      <Button asChild variant="ghost" size="sm">
                        <a
                          href={s.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Website
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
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
