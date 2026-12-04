import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminApplicantsPage } from '../../modules/admin/applicants/AdminApplicantsPage';
import { AdminAvailabilityPage } from '../../modules/admin/availability/AdminAvailabilityPage';
import { AdminBookingsPage } from '../../modules/admin/bookings/AdminBookingsPage';
import { AdminCorporatePage } from '../../modules/admin/corporate/AdminCorporatePage';
import { AdminDashboardPage } from '../../modules/admin/dashboard/AdminDashboardPage';
import { AdminLayout } from '../../modules/admin/layouts/AdminLayout';
import { AdminNotificationsPage } from '../../modules/admin/notifications/AdminNotificationsPage';
import { AdminReportsPage } from '../../modules/admin/reports/AdminReportsPage';
import { AdminReviewsPage } from '../../modules/admin/reviews/AdminReviewsPage';
import { AdminSettingsPage } from '../../modules/admin/settings/AdminSettingsPage';
import { AdminSkillsPage } from '../../modules/admin/skills/AdminSkillsPage';
import { AdminTrainerDetailPage } from '../../modules/admin/trainers/AdminTrainerDetailPage';
import { AdminTrainersPage } from '../../modules/admin/trainers/AdminTrainersPage';
import { AdminTrainingPage } from '../../modules/admin/training/AdminTrainingPage';
import { ApplicantBookingsPage } from '../../modules/applicant/bookings/ApplicantBookingsPage';
import { ApplicantCorporatePage } from '../../modules/applicant/corporate/ApplicantCorporatePage';
import { ApplicantDashboardPage } from '../../modules/applicant/dashboard/ApplicantDashboardPage';
import { ApplicantReviewsPage } from '../../modules/applicant/reviews/ApplicantReviewsPage';
import { HomePage } from '../../modules/applicant/home/HomePage';
import { ApplicantLayout } from '../../modules/applicant/layouts/ApplicantLayout';
import { ApplicantProfilePage } from '../../modules/applicant/profile/ApplicantProfilePage';
import { ForgotPasswordPage } from '../../modules/auth/pages/ForgotPasswordPage';
import { LoginPage } from '../../modules/auth/pages/LoginPage';
import { RegisterPage } from '../../modules/auth/pages/RegisterPage';
import { ResetPasswordPage } from '../../modules/auth/pages/ResetPasswordPage';
import { VerifyEmailPage } from '../../modules/auth/pages/VerifyEmailPage';
import { NotificationsPage } from '../../modules/notifications/pages/NotificationsPage';
import { AboutPage } from '../../modules/public/pages/AboutPage';
import { CompareTrainersPage } from '../../modules/public/pages/CompareTrainersPage';
import { ContactPage } from '../../modules/public/pages/ContactPage';
import { CorporateTrainingPage } from '../../modules/public/pages/CorporateTrainingPage';
import { FaqPage } from '../../modules/public/pages/FaqPage';
import { FindTrainersPage } from '../../modules/public/pages/FindTrainersPage';
import { PublicDemosPage } from '../../modules/public/pages/PublicDemosPage';
import { TrainerPublicDetailPage } from '../../modules/public/pages/TrainerPublicDetailPage';
import { TrainerAvailabilityPage } from '../../modules/trainer/availability/TrainerAvailabilityPage';
import { TrainerBookingsPage } from '../../modules/trainer/bookings/TrainerBookingsPage';
import { TrainerSessionsPage } from '../../modules/trainer/bookings/TrainerSessionsPage';
import { TrainerCorporateInquiriesPage } from '../../modules/trainer/corporate/TrainerCorporateInquiriesPage';
import { TrainerDashboardPage } from '../../modules/trainer/dashboard/TrainerDashboardPage';
import { TrainerDemosPage } from '../../modules/trainer/demos/TrainerDemosPage';
import { TrainerLayout } from '../../modules/trainer/layouts/TrainerLayout';
import { TrainerOfferingsPage } from '../../modules/trainer/offerings/TrainerOfferingsPage';
import { TrainerProfilePage } from '../../modules/trainer/profile/TrainerProfilePage';
import { TrainerSkillsPage } from '../../modules/trainer/skills/TrainerSkillsPage';
import { AccountSettingsPage } from '../../shared/components/AccountSettingsPage';
import { PublicLayout } from '../../shared/layouts/PublicLayout';
import { ProtectedRoute } from '../guards/ProtectedRoute';
import { RoleGuard } from '../guards/RoleGuard';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/trainers" element={<FindTrainersPage />} />
          <Route path="/trainers/compare" element={<CompareTrainersPage />} />
          <Route path="/trainers/:id" element={<TrainerPublicDetailPage />} />
          <Route path="/demos" element={<PublicDemosPage />} />
          <Route path="/corporate-training" element={<CorporateTrainingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
        </Route>

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        <Route element={<ProtectedRoute />}>
          {/* MODULE A: ADMIN PORTAL */}
          <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="trainers" element={<AdminTrainersPage />} />
              <Route path="trainers/:id" element={<AdminTrainerDetailPage />} />
              <Route path="training" element={<AdminTrainingPage />} />
              <Route path="availability" element={<AdminAvailabilityPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="corporate" element={<AdminCorporatePage />} />
              <Route path="applicants" element={<AdminApplicantsPage />} />
              <Route path="reviews" element={<AdminReviewsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="skills" element={<AdminSkillsPage />} />
              <Route path="notifications" element={<AdminNotificationsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>

          {/* MODULE B: TRAINER PORTAL */}
          <Route element={<RoleGuard allowedRoles={['TRAINER']} />}>
            <Route path="/trainer" element={<TrainerLayout />}>
              <Route index element={<Navigate to="/trainer/dashboard" replace />} />
              <Route path="dashboard" element={<TrainerDashboardPage />} />
              <Route path="profile" element={<TrainerProfilePage />} />
              <Route path="skills" element={<TrainerSkillsPage />} />
              <Route path="demos" element={<TrainerDemosPage />} />
              <Route path="offerings" element={<TrainerOfferingsPage />} />
              <Route path="availability" element={<TrainerAvailabilityPage />} />
              <Route path="bookings" element={<TrainerBookingsPage />} />
              <Route path="sessions" element={<TrainerSessionsPage />} />
              <Route path="corporate-inquiries" element={<TrainerCorporateInquiriesPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<AccountSettingsPage />} />
            </Route>
          </Route>

          {/* MODULE C: APPLICANT PORTAL */}
          <Route element={<RoleGuard allowedRoles={['APPLICANT']} />}>
            <Route path="/applicant" element={<ApplicantLayout />}>
              <Route index element={<Navigate to="/applicant/dashboard" replace />} />
              <Route path="dashboard" element={<ApplicantDashboardPage />} />
              <Route path="find-trainers" element={<FindTrainersPage inPortal />} />
              <Route path="trainers/:id" element={<TrainerPublicDetailPage inPortal />} />
              <Route path="bookings" element={<ApplicantBookingsPage />} />
              <Route path="corporate" element={<ApplicantCorporatePage />} />
              <Route path="reviews" element={<ApplicantReviewsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ApplicantProfilePage />} />
              <Route path="settings" element={<AccountSettingsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
