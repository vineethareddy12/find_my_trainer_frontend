import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminCorporatePage } from '../../admin/corporate/AdminCorporatePage';
import { ApplicantCorporatePage } from '../../applicant/corporate/ApplicantCorporatePage';
import { TrainerCorporateInquiriesPage } from '../../trainer/corporate/TrainerCorporateInquiriesPage';
import {
  CorporateQuotationDto,
  CorporateRequestDetailDto,
  CorporateRequestSummaryDto,
  TrainerCorporateInquiryDto,
  corporateApi,
} from '../services/corporateApi';
import { apiClient } from '../../../shared/services/apiClient';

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

const sampleMeta = { page: 1, limit: 50, total: 1, totalPages: 1 };

const sampleQuote: CorporateQuotationDto = {
  id: 'qt-1',
  quotationNumber: 'QT-2026-00001',
  corporateRequestId: 'cr-1',
  version: 1,
  title: '5-Day Spring Boot Enterprise Cohort',
  lineItems: [
    {
      label: 'Instructor Bootcamp (5 Days)',
      description: 'Hands-on labs',
      quantity: 5,
      unitPrice: 35000,
      lineTotal: 175000,
    },
  ],
  subtotalAmount: 175000,
  taxAmount: 31500,
  totalAmount: 206500,
  currency: 'INR',
  validUntil: '2026-12-30',
  termsAndConditions: '50% advance payment',
  status: 'SENT',
  createdByName: 'Platform Administrator',
  sentAt: '2026-12-03T10:00:00.000Z',
  decidedAt: null,
  decisionRemarks: null,
};

const sampleRequestSummary: CorporateRequestSummaryDto = {
  id: 'cr-1',
  referenceCode: 'CORP-2026-00001',
  companyName: 'Acme Engineering Pvt Ltd',
  contactPersonName: 'Sravya Rao',
  contactEmail: 'ld@acme.example.com',
  contactPhone: '+919900011223',
  technologyScope: 'Spring Boot & Kubernetes',
  participantCount: 25,
  deliveryMode: 'ONLINE',
  preferredStartDate: '2026-12-20',
  preferredEndDate: '2026-12-24',
  preferredStartTime: '09:30',
  preferredEndTime: '17:30',
  applicantTimezone: 'Asia/Kolkata',
  durationHours: 32,
  durationDays: 5,
  locationCity: 'Hyderabad',
  status: 'QUOTED',
  selectedTrainerProfileId: null,
  selectedTrainerName: null,
  bookingId: null,
  bookingNumber: null,
  shortlistCount: 1,
  quotationCount: 1,
  latestQuotation: sampleQuote,
  createdAt: '2026-12-03T09:00:00.000Z',
  updatedAt: '2026-12-03T10:00:00.000Z',
};

const sampleRequestDetail: CorporateRequestDetailDto = {
  ...sampleRequestSummary,
  corporateClient: {
    id: 'cc-1',
    companyName: 'Acme Engineering Pvt Ltd',
    contactPersonName: 'Sravya Rao',
    contactEmail: 'ld@acme.example.com',
    contactPhone: '+919900011223',
    billingAddress: 'HITEC City, Hyderabad',
    gstOrTaxId: '36ABCDE1234F1Z5',
    createdAt: '2026-12-03T09:00:00.000Z',
    requestCount: 1,
  },
  trainingObjectives: 'Microservices production readiness',
  locationVenue: null,
  adminNotes: null,
  shortlists: [
    {
      id: 'sl-1',
      corporateRequestId: 'cr-1',
      trainerProfileId: 'tp-1',
      trainerName: 'Vineetha Busireddy',
      status: 'TRAINER_AVAILABLE',
      inquiryNotes: 'Available for enterprise batch?',
      trainerResponseNote: 'Confirmed available',
      trainerProposedFee: 120000,
      currency: 'INR',
      respondedAt: '2026-12-03T09:30:00.000Z',
      createdAt: '2026-12-03T09:10:00.000Z',
    },
  ],
  quotations: [sampleQuote],
};

const sampleTrainerInquiry: TrainerCorporateInquiryDto = {
  shortlistId: 'sl-1',
  corporateRequestId: 'cr-1',
  referenceCode: 'CORP-2026-00001',
  organizationSectorLabel: 'Enterprise Cohort • 25 Learners (Admin-Managed)',
  technologyScope: 'Spring Boot & Kubernetes',
  trainingObjectives: 'Microservices production readiness',
  participantCount: 25,
  deliveryMode: 'ONLINE',
  preferredStartDate: '2026-12-20',
  preferredEndDate: '2026-12-24',
  preferredStartTime: '09:30',
  preferredEndTime: '17:30',
  applicantTimezone: 'Asia/Kolkata',
  durationHours: 32,
  durationDays: 5,
  locationCity: 'Hyderabad',
  requestStatus: 'SHORTLISTING',
  shortlistStatus: 'INQUIRY_SENT',
  inquiryNotes: 'Admin shortlisted you for enterprise cohort',
  trainerResponseNote: null,
  trainerProposedFee: null,
  currency: 'INR',
  respondedAt: null,
  createdAt: '2026-12-03T09:10:00.000Z',
};

describe('Phase 6 — Corporate Training & Quotation UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Applicant Corporate Portal with quotation review and Accept/Decline workflow', async () => {
    vi.spyOn(corporateApi, 'listApplicantRequests').mockResolvedValue({
      items: [sampleRequestSummary],
      meta: sampleMeta,
    });
    vi.spyOn(corporateApi, 'getApplicantRequestDetail').mockResolvedValue(sampleRequestDetail);
    const decideSpy = vi.spyOn(corporateApi, 'decideQuotation').mockResolvedValue({
      ...sampleQuote,
      status: 'ACCEPTED',
    });

    renderWithQuery(<ApplicantCorporatePage />);

    await waitFor(() => {
      expect(screen.getByText(/Spring Boot & Kubernetes/i)).toBeTruthy();
      expect(screen.getByText(/QT-2026-00001/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Inspect & Quotations/i }));

    await waitFor(() => {
      expect(screen.getByText(/5-Day Spring Boot Enterprise Cohort/i)).toBeTruthy();
      expect(screen.getByText(/Total Proposal Amount/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Accept Proposal/i }));
    await waitFor(() => {
      expect(screen.getByText(/Accept Quotation QT-2026-00001\?/i)).toBeTruthy();
    });

    const confirmButtons = screen.getAllByRole('button', { name: /Accept Proposal/i });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => {
      expect(decideSpy).toHaveBeenCalledWith('qt-1', expect.objectContaining({ decision: 'ACCEPT' }));
    });
  });

  it('renders Trainer Corporate Inquiries without exposing client contact PII and submits proposed fee', async () => {
    vi.spyOn(corporateApi, 'listTrainerInquiries').mockResolvedValue({
      items: [sampleTrainerInquiry],
      meta: sampleMeta,
    });
    const respondSpy = vi.spyOn(corporateApi, 'respondToTrainerInquiry').mockResolvedValue({
      ...sampleTrainerInquiry,
      shortlistStatus: 'TRAINER_AVAILABLE',
      trainerProposedFee: 125000,
    });

    renderWithQuery(<TrainerCorporateInquiriesPage />);

    await waitFor(() => {
      expect(screen.getByText(/CORP-2026-00001/i)).toBeTruthy();
      expect(screen.getByText(/Enterprise Cohort • 25 Learners \(Admin-Managed\)/i)).toBeTruthy();
    });

    expect(screen.queryByText(/ld@acme\.example\.com/i)).toBeNull();
    expect(screen.queryByText(/Acme Engineering/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Respond to Admin/i }));
    await waitFor(() => {
      expect(screen.getByText(/Proposed Trainer Fee \(Your Payout\)/i)).toBeTruthy();
    });

    const feeInput = screen.getByPlaceholderText(/120000/i);
    fireEvent.change(feeInput, { target: { value: '125000' } });
    fireEvent.click(screen.getByRole('button', { name: /Send Corporate Response to Admin/i }));

    await waitFor(() => {
      expect(respondSpy).toHaveBeenCalledWith(
        'sl-1',
        expect.objectContaining({ available: true, trainerProposedFee: 125000 }),
      );
    });
  });

  it('renders Admin Corporate Portal 5 tabs and allows finalization after quotation acceptance', async () => {
    const acceptedDetail: CorporateRequestDetailDto = {
      ...sampleRequestDetail,
      status: 'PROPOSAL_ACCEPTED',
      quotations: [{ ...sampleQuote, status: 'ACCEPTED' }],
    };

    vi.spyOn(corporateApi, 'adminListRequests').mockResolvedValue({
      items: [{ ...sampleRequestSummary, status: 'PROPOSAL_ACCEPTED' }],
      meta: sampleMeta,
    });
    vi.spyOn(corporateApi, 'adminGetRequestDetail').mockResolvedValue(acceptedDetail);
    vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { data: [] } } as never);

    renderWithQuery(<AdminCorporatePage />);

    expect(screen.getByRole('tab', { name: /Training Requests/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Trainer Shortlisting/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Quotations/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Corporate Bookings/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Corporate Organizations/i })).toBeTruthy();

    await waitFor(() => {
      expect(screen.getAllByText(/CORP-2026-00001/i).length).toBeGreaterThanOrEqual(1);
    });

    const manageButtons = screen.getAllByRole('button', { name: /Manage Workflow/i });
    fireEvent.click(manageButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/3\. Finalize Trainer & Confirm Corporate Booking/i)).toBeTruthy();
      expect(screen.getByText(/Trainer Proposed Fee:\s*INR\s*(120,000|1,20,000)/i)).toBeTruthy();
    });
  });
});
