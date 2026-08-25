import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { AppLayout, ProtectedRoute } from "@/components/layout";
import { Role } from "@/types";
import LoginPage from "@/pages/Login";
import RegisterPage from "@/pages/Register";
import VerifyOtpPage from "@/pages/VerifyOtp";
import DashboardPage from "@/pages/Dashboard";
import AppointmentsPage from "@/pages/Appointments";
import ServicesPage from "@/pages/Services";
import ProductsPage from "@/pages/Products";
import UsersPage from "@/pages/Users";
import BusinessAuthPage from "@/pages/BusinessAuth";
import CatalogPage from "@/pages/Catalog";
import BookAppointmentPage from "@/pages/BookAppointment";
import MyAppointmentsPage from "@/pages/MyAppointments";
import PortfolioManagePage from "@/pages/PortfolioManage";
import ScheduleManagePage from "@/pages/ScheduleManage";
import CompleteProfilePage from "@/pages/CompleteProfile";
import RegisterBusinessPage from "@/pages/RegisterBusiness";
import BillingPage from "@/pages/Billing";
import BillingSuccessPage from "@/pages/BillingSuccess";
import BillingCancelPage from "@/pages/BillingCancel";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        {/* Public self-serve signup for businesses contracting the service. */}
        <Route path="/register-business" element={<RegisterBusinessPage />} />
        <Route path="/verify-otp" element={<VerifyOtpPage />} />
        <Route path="/n/:slug" element={<BusinessAuthPage />} />

        {/* Signed in, but the profile still needs a phone. Outside ProtectedRoute because
            that guard redirects here — nesting it would loop. */}
        <Route path="/complete-profile" element={<CompleteProfilePage />} />

        {/* Stripe checkout return URLs. Full-page, outside the app shell. */}
        <Route element={<ProtectedRoute allowedRoles={[Role.ADMIN, Role.SUPER_ADMIN]} />}>
          <Route path="/billing/success" element={<BillingSuccessPage />} />
          <Route path="/billing/cancel" element={<BillingCancelPage />} />
        </Route>

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={[Role.ADMIN]} />}>
              <Route index element={<DashboardPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={[Role.ADMIN, Role.PROFESIONAL, Role.RECEPCIONISTA]} />}>
              <Route path="/appointments" element={<AppointmentsPage />} />
            </Route>
            <Route path="/catalog" element={<CatalogPage />} />
            <Route element={<ProtectedRoute allowedRoles={[Role.CLIENTE, Role.PACIENTE]} />}>
              <Route path="/book" element={<BookAppointmentPage />} />
              <Route path="/my-appointments" element={<MyAppointmentsPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={[Role.ADMIN, Role.PROFESIONAL]} />}>
              <Route path="/portfolio-manage" element={<PortfolioManagePage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={[Role.ADMIN]} />}>
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/schedule-manage" element={<ScheduleManagePage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={[Role.ADMIN, Role.SUPER_ADMIN]} />}>
              <Route path="/billing" element={<BillingPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/catalog" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
