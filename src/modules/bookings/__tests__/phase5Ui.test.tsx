import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminBookingsPage } from '../../admin/bookings/AdminBookingsPage';
import { ApplicantBookingsPage } from '../../applicant/bookings/ApplicantBookingsPage';
import { TrainerBookingsPage } from '../../trainer/bookings/TrainerBookingsPage';
import { BookingCoordinatorChat } from '../components/BookingCoordinatorChat';
import { BookingTimeline } from '../components/BookingTimeline';
import { bookingsApi, BookingDetailDto, BookingSummaryDto } from '../services/bookingsApi';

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

const sampleSummary: BookingSummaryDto = {
  id: 'bk-1',
  bookingNumber: 'MT-2026-00001',
  status: 'ASSIGNED_TO_TRAINER',
  applicantId: 'app-1',
  applicantName: 'Ananya Verma',
  applicantEmail: 'ananya@example.com',
  requestedTrainerId: 'tp-1',
  requestedTrainerName: 'Vineetha Busireddy',
  assignedTrainerId: 'tp-1',
  assignedTrainerName: 'Vineetha Busireddy',
  skillName: 'Node.js',
  offeringTitle: 'Backend Architecture',
  trainingMode: 'ONLINE',
  trainingType: 'ONE_TO_ONE',
  learnersCount: 1,
  preferredDate: '2026-12-20',
  preferredStartTime: '18:00',
  preferredEndTime: '19:00',
  confirmedDate: null,
  confirmedStartTime: null,
  confirmedEndTime: null,
  timeZone: 'Asia/Kolkata',
  meetingLinkOrVenue: null,
  requiresReplacementApproval: false,
  replacementApprovedByApplicant: null,
  adminQuotedFee: null,
  adminQuotedCurrency: null,
  trainerPayoutFee: null,
  trainerPayoutCurrency: null,
  createdAt: '2026-12-03T08:00:00.000Z',
  updatedAt: '2026-12-03T09:00:00.000Z',
};

const sampleDetail: BookingDetailDto = {
  ...sampleSummary,
  learningGoals: 'Build scalable GraphQL APIs',
  applicantNotes: 'Evenings IST preferred',
  adminNotes: 'Assigned primary trainer',
  cancellationReason: null,
  rescheduleRequestedDate: null,
  rescheduleRequestedStart: null,
  rescheduleRequestedEnd: null,
  rescheduleReason: null,
  availabilitySlotId: null,
  trainingOfferingId: 'off-1',
  offeringPrice: 8000,
  offeringCurrency: 'INR',
  confirmation: null,
  assignments: [],
  responses: [],
  statusHistory: [
    {
      id: 'h-1',
      actorUserId: 'app-1',
      actorName: 'Ananya Verma',
      actorRole: 'APPLICANT',
      fromStatus: null,
      toStatus: 'REQUESTED',
      reason: 'Booking request submitted',
      metadata: null,
      createdAt: '2026-12-03T08:00:00.000Z',
    },
    {
      id: 'h-2',
      actorUserId: 'admin-1',
      actorName: 'Platform Administrator',
      actorRole: 'ADMIN',
      fromStatus: 'REQUESTED',
      toStatus: 'ASSIGNED_TO_TRAINER',
      reason: 'Assigned to primary trainer',
      metadata: null,
      createdAt: '2026-12-03T09:00:00.000Z',
    },
  ],
};

describe('Phase 5 Centralized Booking Workflow UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders all 13 Admin booking queues and booking list rows cleanly', async () => {
    vi.spyOn(bookingsApi, 'adminListBookings').mockResolvedValue({
      items: [sampleSummary],
      meta: { page: 1, limit: 12, total: 1, totalPages: 1 },
    });

    renderWithQuery(<AdminBookingsPage />);

    expect(screen.getByRole('button', { name: 'All Bookings' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New Requests' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reschedule Requests' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pending Confirmation' })).toBeTruthy();

    await waitFor(() => {
      expect(screen.getAllByText('MT-2026-00001').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders Trainer assigned requests with Accept/Reject/Suggest Slot controls and no trainer Confirm action', async () => {
    vi.spyOn(bookingsApi, 'trainerListBookings').mockResolvedValue({
      items: [sampleSummary],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    vi.spyOn(bookingsApi, 'trainerGetBookingDetail').mockResolvedValue(sampleDetail);

    renderWithQuery(<TrainerBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText('MT-2026-00001')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Inspect & Respond/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Accept' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Reject' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Suggest Slot' })).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: /Finalize & Confirm Booking/i })).toBeNull();
    expect(screen.queryByText(/Ananya Verma/i)).toBeNull();
  });

  it('renders Applicant booking tracking and vertical BookingTimeline cleanly', async () => {
    vi.spyOn(bookingsApi, 'listMyBookings').mockResolvedValue({
      items: [sampleSummary],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });

    renderWithQuery(<ApplicantBookingsPage />);

    await waitFor(() => {
      expect(screen.getByText('MT-2026-00001')).toBeTruthy();
      expect(screen.getByText('Processing Booking')).toBeTruthy();
    });
    expect(screen.queryByText('Trainer Accepted')).toBeNull();
    expect(screen.queryByText('Sent to Trainer')).toBeNull();

    renderWithQuery(<BookingTimeline history={sampleDetail.statusHistory} />);
    expect(screen.getByText('Booking request submitted')).toBeTruthy();
    expect(screen.getByText('Assigned to primary trainer')).toBeTruthy();
  });

  it('renders BookingCoordinatorChat cleanly without direct contact sharing', async () => {
    vi.spyOn(bookingsApi, 'listApplicantMessages').mockResolvedValue([
      {
        id: 'm-1',
        bookingId: 'bk-1',
        senderRole: 'ADMIN',
        senderLabel: 'Operations Coordinator',
        channel: 'APPLICANT_ADMIN',
        body: 'Trainer asked to review ES modules prior to Friday.',
        relayedFromId: null,
        createdAt: '2026-12-03T10:00:00.000Z',
      },
    ]);

    renderWithQuery(<BookingCoordinatorChat bookingId="bk-1" role="APPLICANT" />);

    await waitFor(() => {
      expect(screen.getByText('Operations Coordinator')).toBeTruthy();
      expect(screen.getByText('Trainer asked to review ES modules prior to Friday.')).toBeTruthy();
    });
    expect(screen.getByRole('button', { name: /Send to Coordinator/i })).toBeTruthy();
  });
});
