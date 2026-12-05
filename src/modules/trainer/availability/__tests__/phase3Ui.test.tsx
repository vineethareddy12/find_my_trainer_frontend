import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../../../shared/services/apiClient';
import { TrainerDashboardPage } from '../../dashboard/TrainerDashboardPage';
import { TrainerOfferingsPage } from '../../offerings/TrainerOfferingsPage';
import { TrainerAvailabilityPage } from '../TrainerAvailabilityPage';

function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Phase 3 Trainer Offerings & Weekly Availability UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders vertical Monday-Sunday mobile day cards and explicit timezone labels on Weekly Availability', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url: string) => {
      if (url === '/trainer/skills') {
        return Promise.resolve({
          data: {
            success: true,
            data: [{ id: 'ts-1', skillName: 'Java', demoVideoId: 'demo-1', demoStatus: 'APPROVED' }],
          },
        });
      }
      if (url === '/trainer/offerings') {
        return Promise.resolve({ data: { success: true, data: [] } });
      }
      if (url === '/trainer/availability') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'rule-1',
                trainerSkillId: 'ts-1',
                skillName: 'Java',
                categoryName: 'Backend',
                trainingOfferingId: null,
                offeringTitle: null,
                trainingMode: 'ONLINE',
                daysOfWeek: ['MON', 'WED'],
                startTime: '18:00',
                endTime: '20:00',
                timeZone: 'Asia/Kolkata',
                timeZoneShort: 'IST',
                sessionDurationMinutes: 60,
                capacity: 5,
                effectiveStartDate: '2026-12-01',
                effectiveEndDate: '2026-12-31',
                isActive: true,
                notes: null,
                upcomingSlotsCount: 16,
              },
            ],
          },
        });
      }
      if (url === '/trainer/blocked-dates') {
        return Promise.resolve({ data: { success: true, data: [] } });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderWithProviders(<TrainerAvailabilityPage />);

    await waitFor(() => {
      expect(screen.getAllByText('Java').length).toBeGreaterThanOrEqual(2);
    });
    expect(screen.getByText('Monday')).toBeTruthy();
    expect(screen.getByText('Sunday')).toBeTruthy();
    expect(screen.getAllByText(/18:00 – 20:00/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Asia\/Kolkata/).length).toBeGreaterThanOrEqual(2);
  });

  it('renders Trainer Offerings delivery modes and offering cards with pricing & capacity', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation((url: string) => {
      if (url === '/trainer/skills') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'ts-1',
                skillName: 'React',
                categoryName: 'Frontend',
                demoVideoId: 'demo-react',
                demoStatus: 'APPROVED',
              },
            ],
          },
        });
      }
      if (url === '/trainer/modes') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              id: 'm-1',
              trainerProfileId: 'tp-1',
              onlineEnabled: true,
              onlinePlatforms: ['Zoom', 'Google Meet'],
              onlineTimingNotes: null,
              primaryTimeZone: 'Asia/Kolkata',
              offlineEnabled: true,
              offlineCity: 'Hyderabad',
              offlineCities: ['Hyderabad', 'Bengaluru'],
              preferredLocations: ['Hitech City', 'Madhapur'],
              travelAvailable: false,
              maxTravelDistanceKm: null,
            },
          },
        });
      }
      if (url === '/trainer/offerings') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'off-1',
                trainerSkillId: 'ts-1',
                skillName: 'React',
                categoryName: 'Frontend',
                trainingMode: 'ONLINE',
                trainingType: 'SMALL_BATCH',
                title: 'React Architecture Cohort',
                description: 'Production TypeScript & React patterns',
                courseDurationValue: 4,
                courseDurationUnit: 'WEEKS',
                totalSessions: 12,
                price: 12000,
                currency: 'INR',
                minBatchSize: 2,
                maxBatchSize: 5,
                isActive: true,
                complianceNotes: null,
                availabilityRulesCount: 1,
                openBatchesCount: 1,
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });

    renderWithProviders(<TrainerOfferingsPage />);

    await waitFor(() => {
      expect(screen.getByText('React Architecture Cohort')).toBeTruthy();
    });
    expect(screen.getByText(/INR 12,000/)).toBeTruthy();
    expect(screen.getByText(/2–5 seats/)).toBeTruthy();
  });

  it('allows profile completion before Admin approval while locking Skills, Demos, Offerings and Availability', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          accountStatus: 'PENDING_APPROVAL',
          accountReviewNotes: null,
          profileApprovalStatus: 'PENDING',
          profileReviewNotes: null,
          isPublished: false,
          profileCompletionPct: 15,
          city: 'Hyderabad',
          primaryExpertise: 'Node.js',
          totalSkills: 0,
          approvedDemos: 0,
          pendingDemos: 0,
          rejectedDemos: 0,
          modesConfigured: false,
          onlineEnabled: false,
          offlineEnabled: false,
          activeOfferingsCount: 0,
          activeRulesCount: 0,
          upcomingSlotsCount: 0,
          profileDetailsComplete: false,
        },
      },
    } as never);

    renderWithProviders(<TrainerDashboardPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Complete Profile Now/i })).toBeTruthy();
    });
    expect(screen.getByText('1. Profile & Docs')).toBeTruthy();
    expect(screen.getAllByText('Locked')).toHaveLength(4);
  });
});
