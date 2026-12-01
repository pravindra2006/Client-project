import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ConsultancyLayout } from "@/components/consultancy/consultancy-shell";
import { MainB2BLayout } from "@/components/main/main-shell";
import { ErrorBoundary } from "@/components/ui";
import { QuoteBasketProvider } from "@/lib/quote-basket";
import {
  AdminExecutivePage,
  AdminLayout,
  AdminLoginPage,
} from "@/pages/admin/AdminAuthAndOverview";
import {
  AdminCmsPage,
  AdminEnquiriesPage,
  AdminProductsPage,
} from "@/pages/admin/AdminCmsAndProducts";
import {
  AdminConsultancyPage,
  AdminPaymentsPage,
  AdminStudentsPage,
  AdminUsersPage,
} from "@/pages/admin/AdminOperations";
import { ConsultancyAuthPage } from "@/pages/consultancy/ConsultancyAuthPages";
import {
  ConsultancyLandingPage,
  ConsultancyPackagesPage,
} from "@/pages/consultancy/ConsultancyPublicPages";
import {
  StudentBookingsPage,
  StudentClassesPage,
  StudentDashboardLayout,
  StudentDownloadsPage,
  StudentLearningPage,
  StudentLessonViewerPage,
  StudentOverviewPage,
  StudentPaymentsPage,
  StudentSuppliersPage,
} from "@/pages/consultancy/StudentDashboardPages";
import {
  CmsDynamicPage,
  ContactPage,
  EnquiryPage,
} from "@/pages/main/CmsInfoPages";
import { HomePage } from "@/pages/main/HomePage";
import { ProductDetailPage, ProductsPage } from "@/pages/main/ProductsPages";

export function App() {
  return (
    <ErrorBoundary>
      <QuoteBasketProvider>
        <BrowserRouter>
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
              <Route path="/consultancy" element={<ConsultancyLandingPage />} />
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
                <Route path="suppliers" element={<StudentSuppliersPage />} />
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
              <Route path="users" element={<AdminUsersPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </QuoteBasketProvider>
    </ErrorBoundary>
  );
}
export default App;
