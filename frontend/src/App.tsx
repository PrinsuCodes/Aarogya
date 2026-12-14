import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LoginPage, PatientRegisterPage, DoctorRegisterPage, HospitalAdminRegisterPage, } from '@/pages/auth'
import { LandingPage } from '@/pages/landing'
import {
  PatientHomePage,
  FindDoctorsPage,
  DoctorDetailPage,
  FindHospitalsPage,
  PatientAppointmentsPage,
  PatientMedicalRecordsPage,
  PatientArticlesPage,
  ArticleDetailPage,
  PatientProfilePage,
} from '@/pages/patient'
import { DashboardPage } from '@/pages/dashboard'
import {

  HospitalAdminDashboardPage,
  HospitalAdminHospitalsPage,
  AddNewHospitalPage,
  HospitalDetailPage,
  HospitalAdminVerificationPage,
  DoctorJoinRequestsPage,
  DoctorJoinRequestDetailPage,
  HospitalAdminDoctorsPage,
  HospitalAdminDoctorDetailPage,
  HospitalAdminProfilePage,
  HospitalAdminAppointmentsPage,
  HospitalAdminAppointmentDetailPage,
  HospitalAdminDoctorLeavesPage,
  HospitalAdminDoctorLeaveDetailPage,
} from '@/pages/hospital-admin'
import {
  SuperAdminDashboardPage,
  DoctorVerificationPage,
  SuperAdminDoctorsPage,
  SuperAdminHospitalAdminsPage,
  SuperAdminHospitalAdminDetailPage,
  SuperAdminHospitalsPage,
} from '@/pages/super-admin'
import {
  DoctorVerificationOnboardingPage,
  DoctorSchedulePage,
  DoctorAppointmentsPage,
  DoctorProfilePage,
  DoctorHospitalsPage,
  DoctorHospitalDetailPage,
  DoctorArticlesPage,
} from '@/pages/doctor'
import { ToastContainer } from '@/components/common'
import { useSocketSubscriber } from '@/hooks/useSocketSubscriber'

function App() {
  useSocketSubscriber()
  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        {/* Public Modern Landing Page */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/landing" element={<LandingPage />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/signin" element={<Navigate to="/login" replace />} />

        {/* Dedicated role-based registration routes */}
        <Route path="/register" element={<Navigate to="/register/patient" replace />} />
        <Route path="/register/patient" element={<PatientRegisterPage />} />
        <Route path="/register/doctor" element={<DoctorRegisterPage />} />
        <Route path="/register/hospital-admin" element={<HospitalAdminRegisterPage />} />

        {/* Dedicated Patient Pages */}
        <Route path="/patient/home" element={<PatientHomePage />} />
        <Route path="/patient/doctors" element={<FindDoctorsPage />} />
        <Route path="/doctors" element={<FindDoctorsPage />} />
        <Route path="/patient/doctors/:id" element={<DoctorDetailPage />} />
        <Route path="/doctors/:id" element={<DoctorDetailPage />} />
        <Route path="/patient/hospitals" element={<FindHospitalsPage />} />
        <Route path="/hospitals" element={<FindHospitalsPage />} />
        <Route path="/patient/appointments" element={<PatientAppointmentsPage />} />
        <Route path="/appointments" element={<PatientAppointmentsPage />} />
        <Route path="/patient/records" element={<PatientMedicalRecordsPage />} />
        <Route path="/records" element={<PatientMedicalRecordsPage />} />
        <Route path="/patient/medical-records" element={<PatientMedicalRecordsPage />} />
        <Route path="/patient/profile" element={<PatientProfilePage />} />
        <Route path="/profile" element={<PatientProfilePage />} />
        <Route path="/patient/articles" element={<PatientArticlesPage />} />
        <Route path="/patient/articles/:slug" element={<ArticleDetailPage />} />
        <Route path="/articles" element={<Navigate to="/patient/articles" replace />} />
        <Route path="/articles/:slug" element={<ArticleDetailPage />} />

        {/* Logged in Dashboard */}
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* Dedicated Doctor Onboarding & Verification Routes */}
        <Route path="/doctor/dashboard" element={<DashboardPage />} />
        <Route path="/doctor" element={<Navigate to="/dashboard" replace />} />
        <Route path="/doctor/profile" element={<DoctorProfilePage />} />
        <Route path="/doctor/profile/edit" element={<DoctorProfilePage />} />
        <Route path="/doctor/hospitals" element={<DoctorHospitalsPage />} />
        <Route path="/doctor/hospitals/:id" element={<DoctorHospitalDetailPage />} />
        <Route path="/doctor/appointments" element={<DoctorAppointmentsPage />} />
        <Route path="/doctor/schedule" element={<DoctorSchedulePage />} />
        <Route path="/doctor/leaves" element={<DoctorSchedulePage initialTab="leaves" />} />
        <Route path="/doctor/verification" element={<DoctorVerificationOnboardingPage />} />
        <Route path="/doctor/onboarding" element={<Navigate to="/doctor/verification" replace />} />
        <Route path="/doctor/complete-profile" element={<Navigate to="/doctor/verification" replace />} />
        <Route path="/doctor/profile/complete" element={<Navigate to="/doctor/verification" replace />} />
        <Route path="/doctor/articles" element={<DoctorArticlesPage />} />

        {/* Dedicated Hospital Admin Routes */}
        <Route path="/hospital-admin/verification" element={<HospitalAdminVerificationPage />} />
        <Route path="/hospital-admin/onboarding" element={<Navigate to="/hospital-admin/verification" replace />} />
        <Route path="/hospital-admin/profile" element={<HospitalAdminProfilePage />} />
        <Route path="/hospital-admin/complete-profile" element={<Navigate to="/hospital-admin/verification" replace />} />
        <Route path="/hospital-admin/dashboard" element={<HospitalAdminDashboardPage />} />
        <Route path="/hospital-admin/hospitals" element={<HospitalAdminHospitalsPage />} />
        <Route path="/hospital-admin/hospitals/new" element={<AddNewHospitalPage />} />
        <Route path="/hospital-admin/hospitals/:id" element={<HospitalDetailPage />} />
        <Route path="/hospital-admin/hospitals/:id/edit" element={<AddNewHospitalPage />} />
        <Route path="/hospital-admin/hospitals/add" element={<Navigate to="/hospital-admin/hospitals/new" replace />} />
        <Route path="/hospital-admin/add-hospital" element={<Navigate to="/hospital-admin/hospitals/new" replace />} />
        <Route path="/hospital-admin/doctors" element={<HospitalAdminDoctorsPage />} />
        <Route path="/hospital-admin/doctors/:id" element={<HospitalAdminDoctorDetailPage />} />
        <Route path="/hospital-admin/join-requests" element={<DoctorJoinRequestsPage />} />
        <Route path="/hospital-admin/join-requests/:id" element={<DoctorJoinRequestDetailPage />} />
        <Route path="/hospital-admin/appointments" element={<HospitalAdminAppointmentsPage />} />
        <Route path="/hospital-admin/appointments/:id" element={<HospitalAdminAppointmentDetailPage />} />
        <Route path="/hospital-admin/leaves" element={<HospitalAdminDoctorLeavesPage />} />
        <Route path="/hospital-admin/leaves/:id" element={<HospitalAdminDoctorLeaveDetailPage />} />
        <Route path="/hospital-admin/doctor-leaves" element={<Navigate to="/hospital-admin/leaves" replace />} />

        {/* Dedicated Super Admin Routes */}
        <Route path="/super-admin/dashboard" element={<SuperAdminDashboardPage />} />
        <Route path="/super-admin/verifications" element={<DoctorVerificationPage />} />
        <Route path="/super-admin/doctors/verifications" element={<Navigate to="/super-admin/verifications" replace />} />
        <Route path="/super-admin/doctors" element={<SuperAdminDoctorsPage />} />
        <Route path="/super-admin/hospital-admins" element={<SuperAdminHospitalAdminsPage />} />
        <Route path="/super-admin/hospital-admins/:id" element={<SuperAdminHospitalAdminDetailPage />} />
        <Route path="/super-admin/hospitals" element={<SuperAdminHospitalsPage />} />
        <Route path="/super-admin" element={<Navigate to="/super-admin/dashboard" replace />} />

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
