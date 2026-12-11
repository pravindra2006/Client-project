import * as React from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { ConsultancyLayout } from "@/components/consultancy";
import { MainB2BLayout } from "@/components/main";
import { CardSkeletonGrid, ErrorBoundary } from "@/components/ui";
import { QuoteBasketProvider } from "@/lib/state";
import {
  CmsDynamicPage,
  ContactPage,
  EnquiryPage,
  HomePage,
  ProductDetailPage,
  ProductsPage,
} from "@/pages/main";
import {
  ConsultancyAuthPage,
  ConsultancyLandingPage,
  ConsultancyPackagesPage,
} from "@/pages/consultancy";

// Route-level code splitting for authenticated portals
const StudentDashboardLayout = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentDashboardLayout,
  })),
);
const StudentOverviewPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentOverviewPage,
  })),
);
const StudentLearningPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentLearningPage,
  })),
);
const StudentLessonViewerPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentLessonViewerPage,
  })),
);
const StudentClassesPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentClassesPage,
  })),
);
const StudentBookingsPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentBookingsPage,
  })),
);
const StudentSuppliersPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentSuppliersPage,
  })),
);
const StudentShortlistPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentShortlistPage,
  })),
);
const StudentRoadmapPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentRoadmapPage,
  })),
);
const StudentEnquiriesPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentEnquiriesPage,
  })),
);
const StudentDownloadsPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentDownloadsPage,
  })),
);
const StudentPaymentsPage = React.lazy(() =>
  import("@/pages/consultancy/dashboard").then((m) => ({
    default: m.StudentPaymentsPage,
  })),
);

const AdminLoginPage = React.lazy(() =>
  import("@/pages/admin/auth").then((m) => ({
    default: m.AdminLoginPage,
  })),
);
const AdminLayout = React.lazy(() =>
  import("@/pages/admin/layout").then((m) => ({
    default: m.AdminLayout,
  })),
);
const AdminExecutivePage = React.lazy(() =>
  import("@/pages/admin/overview").then((m) => ({
    default: m.AdminExecutivePage,
  })),
);
const AdminCmsPage = React.lazy(() =>
  import("@/pages/admin/cms").then((m) => ({
    default: m.AdminCmsPage,
  })),
);
const AdminProductsPage = React.lazy(() =>
  import("@/pages/admin/products").then((m) => ({
    default: m.AdminProductsPage,
  })),
);
const AdminEnquiriesPage = React.lazy(() =>
  import("@/pages/admin/enquiries").then((m) => ({
    default: m.AdminEnquiriesPage,
  })),
);
const AdminConsultancyPage = React.lazy(() =>
  import("@/pages/admin/consultancy").then((m) => ({
    default: m.AdminConsultancyPage,
  })),
);
const AdminStudentsPage = React.lazy(() =>
  import("@/pages/admin/students").then((m) => ({
    default: m.AdminStudentsPage,
  })),
);
const AdminPaymentsPage = React.lazy(() =>
  import("@/pages/admin/payments").then((m) => ({
    default: m.AdminPaymentsPage,
  })),
);
const AdminCouponsPage = React.lazy(() =>
  import("@/pages/admin/coupons").then((m) => ({
    default: m.AdminCouponsPage,
  })),
);
const AdminUsersPage = React.lazy(() =>
  import("@/pages/admin/users").then((m) => ({
    default: m.AdminUsersPage,
  })),
);

function ScrollToTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function PortalFallback() {
  return (
    <div className="section-container py-12">
      <CardSkeletonGrid count={4} />
    </div>
  );
}

export function App() {
  React.useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
      !window.matchMedia?.("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    let rafId = 0;
    let pendingTarget: HTMLElement | null = null;
    let clientX = 0;
    let clientY = 0;

    const flush = () => {
      rafId = 0;
      if (!pendingTarget) return;
      const rect = pendingTarget.getBoundingClientRect();
      pendingTarget.style.setProperty("--glare-x", `${clientX - rect.left}px`);
      pendingTarget.style.setProperty("--glare-y", `${clientY - rect.top}px`);
      pendingTarget = null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        ".card-hover-lift, .card-glare",
      );
      if (!el) return;
      pendingTarget = el;
      clientX = e.clientX;
      clientY = e.clientY;
      if (!rafId) rafId = window.requestAnimationFrame(flush);
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <ErrorBoundary>
      <QuoteBasketProvider>
        <BrowserRouter>
          <ScrollToTop />
          <React.Suspense fallback={<PortalFallback />}>
            <Routes>
              {/* Vertical A: B2B Fragrance Manufacturing */}
              <Route element={<MainB2BLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route
                  path="/about"
                  element={
                    <CmsDynamicPage
                      slug="about"
                      eyebrow="Company Profile"
                      fallbackTitle="About Devashish Perfumery House"
                    />
                  }
                />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/products/:slug" element={<ProductDetailPage />} />
                <Route
                  path="/industries"
                  element={
                    <CmsDynamicPage
                      slug="industries"
                      eyebrow="Industrial Applications"
                      fallbackTitle="Industries We Serve"
                    />
                  }
                />
                <Route
                  path="/manufacturing"
                  element={
                    <CmsDynamicPage
                      slug="manufacturing"
                      eyebrow="Infrastructure & QC"
                      fallbackTitle="Manufacturing & Quality Assurance"
                    />
                  }
                />
                <Route
                  path="/gallery"
                  element={
                    <CmsDynamicPage
                      slug="gallery"
                      eyebrow="Facility & Formulations"
                      fallbackTitle="Factory & Product Gallery"
                    />
                  }
                />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/enquiry" element={<EnquiryPage />} />
                <Route
                  path="/login"
                  element={<ConsultancyAuthPage mode="login" />}
                />
                <Route
                  path="/register"
                  element={<ConsultancyAuthPage mode="register" />}
                />
              </Route>

              {/* Vertical B: Independent Agarbatti Consultancy */}
              <Route element={<ConsultancyLayout />}>
                <Route
                  path="/consultancy"
                  element={<ConsultancyLandingPage />}
                />
                <Route
                  path="/consultancy/packages"
                  element={<ConsultancyPackagesPage />}
                />
                <Route
                  path="/consultancy/login"
                  element={<ConsultancyAuthPage mode="login" />}
                />
                <Route
                  path="/consultancy/register"
                  element={<ConsultancyAuthPage mode="register" />}
                />
                <Route
                  path="/consultancy/dashboard"
                  element={<StudentDashboardLayout />}
                >
                  <Route index element={<StudentOverviewPage />} />
                  <Route path="learning" element={<StudentLearningPage />} />
                  <Route
                    path="learning/:lessonId"
                    element={<StudentLessonViewerPage />}
                  />
                  <Route path="classes" element={<StudentClassesPage />} />
                  <Route path="bookings" element={<StudentBookingsPage />} />
                  <Route path="roadmap" element={<StudentRoadmapPage />} />
                  <Route path="suppliers" element={<StudentSuppliersPage />} />
                  <Route path="shortlist" element={<StudentShortlistPage />} />
                  <Route path="enquiries" element={<StudentEnquiriesPage />} />
                  <Route path="downloads" element={<StudentDownloadsPage />} />
                  <Route path="payments" element={<StudentPaymentsPage />} />
                </Route>
              </Route>

              {/* Centralized Admin Panel */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminExecutivePage />} />
                <Route path="cms" element={<AdminCmsPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="enquiries" element={<AdminEnquiriesPage />} />
                <Route path="consultancy" element={<AdminConsultancyPage />} />
                <Route path="students" element={<AdminStudentsPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route path="coupons" element={<AdminCouponsPage />} />
                <Route path="users" element={<AdminUsersPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </React.Suspense>
        </BrowserRouter>
      </QuoteBasketProvider>
    </ErrorBoundary>
  );
}
export default App;
