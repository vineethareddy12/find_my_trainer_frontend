import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminNotificationsPage } from '../../admin/notifications/AdminNotificationsPage';
import { AdminReportsPage } from '../../admin/reports/AdminReportsPage';
import { reportsApi } from '../../admin/reports/services/reportsApi';
import { AdminReviewsPage } from '../../admin/reviews/AdminReviewsPage';
import { ApplicantReviewsPage } from '../../applicant/reviews/ApplicantReviewsPage';
import { reviewsApi, TrainerReviewDto } from '../services/reviewsApi';

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const sampleReview: TrainerReviewDto = {
  id: 'rev-1',
  bookingId: 'bk-1',
  bookingNumber: 'MT-2026-00001',
  trainerProfileId: 'tp-1',
  trainerName: 'Vineetha Busireddy',
  applicantUserId: 'app-1',
  applicantName: 'Sravya Rao',
  rating: 5,
  title: 'Outstanding architecture sessions',
  comment: 'Hands-on labs made Kubernetes concepts super clear.',
  status: 'PENDING',
  isApproved: false,
  isReported: false,
  reportReason: null,
  moderationNotes: null,
  moderatedAt: null,
  createdAt: '2026-12-04T06:00:00.000Z',
};

describe('Phase 7 — Reviews, Analytics Reports & Notification Templates UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders ApplicantReviewsPage eligible completed sessions and submits star rating modal', async () => {
    vi.spyOn(reviewsApi, 'listEligibleBookings').mockResolvedValue([
      {
        bookingId: 'bk-1',
        bookingNumber: 'MT-2026-00001',
        trainerProfileId: 'tp-1',
        trainerName: 'Vineetha Busireddy',
        skillName: 'Node.js',
        completedDate: '2026-12-02',
        trainingMode: 'ONLINE',
      },
    ]);
    vi.spyOn(reviewsApi, 'listMyReviews').mockResolvedValue([sampleReview]);
    const submitSpy = vi.spyOn(reviewsApi, 'submitReview').mockResolvedValue(sampleReview);

    renderWithQuery(<ApplicantReviewsPage />);

    await waitFor(() => {
      expect(screen.getByText('Node.js')).toBeTruthy();
      expect(screen.getByText(/Pending Moderation/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Rate & Review Trainer/i }));
    await waitFor(() => {
      expect(screen.getByText(/Overall Rating \*/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Submit Review/i }));
    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(
        expect.objectContaining({ bookingId: 'bk-1', rating: 5 }),
      );
    });
  });

  it('renders AdminReviewsPage moderation queue and approves review', async () => {
    vi.spyOn(reviewsApi, 'adminListReviews').mockResolvedValue({
      items: [sampleReview],
      meta: { page: 1, limit: 50, total: 1, totalPages: 1 },
    });
    const modSpy = vi.spyOn(reviewsApi, 'adminModerateReview').mockResolvedValue({
      ...sampleReview,
      status: 'APPROVED',
      isApproved: true,
    });

    renderWithQuery(<AdminReviewsPage />);

    expect(screen.getByRole('tab', { name: /Pending Reviews/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Reported Reviews/i })).toBeTruthy();

    await waitFor(() => {
      expect(screen.getAllByText('Vineetha Busireddy').length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Moderate/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Approve & Publish/i })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Approve & Publish/i }));
    await waitFor(() => {
      expect(modSpy).toHaveBeenCalledWith('rev-1', expect.objectContaining({ action: 'APPROVE' }));
    });
  });

  it('renders AdminReportsPage analytics KPIs, sub-tabs, charts, and CSV exports', async () => {
    vi.spyOn(reportsApi, 'getSummary').mockResolvedValue({
      kpis: {
        totalTrainers: 8,
        publishedTrainers: 5,
        pendingTrainerApprovals: 2,
        pendingDemoReviews: 1,
        totalApplicants: 24,
        studentApplicants: 18,
        corporateApplicants: 6,
        totalBookings: 14,
        pendingBookings: 3,
        confirmedBookings: 6,
        completedBookings: 4,
        cancelledOrRejectedBookings: 1,
        averageTurnaroundHours: 4.5,
        repeatApplicantRatePct: 35,
        totalCorporateRequests: 3,
        confirmedCorporateBookings: 2,
        pendingReviewsModeration: 1,
        paymentGateway: {
          provider: 'none',
          configured: false,
          mode: 'manual_invoicing',
          message: 'Manual invoicing active',
        },
      },
      bookingStatusDistribution: [{ label: 'CONFIRMED', count: 6 }],
      modeDistribution: [{ label: 'ONLINE', count: 10 }],
      skillDemand: [{ label: 'Spring Boot', count: 7 }],
      monthlyBookingTrends: [{ label: '2026-12', count: 14 }],
      topTrainers: [],
      recentActivity: [],
    });

    renderWithQuery(<AdminReportsPage />);

    await waitFor(() => {
      expect(screen.getByText(/Monthly Booking Trends/i)).toBeTruthy();
      expect(screen.getByText('Spring Boot')).toBeTruthy();
      expect(screen.getByText(/4\.5h/)).toBeTruthy();
    });

    expect(screen.getByRole('tab', { name: /Trainer Reports/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Skill Demand/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Export Bookings CSV/i })).toBeTruthy();
  });

  it('renders AdminNotificationsPage 3 tabs and notification templates editor', async () => {
    vi.spyOn(reportsApi, 'listNotificationTemplates').mockResolvedValue([
      {
        id: 'tpl-1',
        key: 'BOOKING_CONFIRMED',
        name: 'Booking Confirmed',
        channel: 'EMAIL_AND_IN_APP',
        subjectTemplate: 'Confirmed {{bookingNumber}}',
        bodyTemplate: 'Hello {{applicantName}}',
        placeholders: ['bookingNumber', 'applicantName'],
        isActive: true,
        updatedAt: '2026-12-04T06:00:00.000Z',
      },
    ]);

    renderWithQuery(<AdminNotificationsPage />);

    expect(screen.getByRole('tab', { name: /In-App Notifications/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Email Delivery Logs/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Notification Templates/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Notification Templates/i }));
    await waitFor(() => {
      expect(screen.getByText('BOOKING_CONFIRMED')).toBeTruthy();
    });
  });
});
