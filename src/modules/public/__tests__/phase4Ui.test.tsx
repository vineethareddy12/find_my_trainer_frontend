import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../../../shared/stores/authStore';
import { CompareTrainersPage } from '../pages/CompareTrainersPage';
import { FindTrainersPage } from '../pages/FindTrainersPage';
import { HomePage } from '../../applicant/home/HomePage';
import { TrainerPublicDetailPage } from '../pages/TrainerPublicDetailPage';
import { publicApi, PublicTrainerCardItem, PublicTrainerDetail } from '../services/publicApi';

function renderWithQuery(ui: React.ReactElement, initialEntries = ['/trainers']) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const sampleTrainerA: PublicTrainerCardItem = {
  id: 'trainer-1',
  fullName: 'Vineetha Busireddy',
  headline: 'Senior Node.js & Cloud Architect',
  primaryExpertise: 'Node.js',
  photoUrl: null,
  experienceYears: 9,
  city: 'Hyderabad',
  state: 'Telangana',
  country: 'India',
  languages: ['English', 'Telugu'],
  modes: ['ONLINE', 'OFFLINE'],
  trainingTypes: ['ONE_TO_ONE', 'CORPORATE'],
  offlineCities: ['Hyderabad'],
  preferredLocations: ['Hitech City'],
  skills: [
    {
      id: 'ts-1',
      skillId: 'sk-1',
      name: 'Node.js',
      categoryId: 'cat-1',
      categoryName: 'Backend',
      proficiencyLevel: 'EXPERT',
      yearsOfExperience: 8,
      approvedDemoCount: 1,
    },
  ],
  startingPrice: 9000,
  currency: 'INR',
  rating: 4.9,
  reviewCount: 12,
  hasApprovedDemo: true,
  approvedDemoCount: 1,
  upcomingSlotCount: 4,
  minCapacity: 1,
  maxCapacity: 15,
};

const sampleTrainerB: PublicTrainerCardItem = {
  ...sampleTrainerA,
  id: 'trainer-2',
  fullName: 'Rohan Mehta',
  headline: 'React & TypeScript Frontend Specialist',
  experienceYears: 6,
  city: 'Bengaluru',
  offlineCities: ['Bengaluru'],
  startingPrice: 6500,
};

describe('Phase 4 Public Marketplace UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.getState().clearSession();
  });

  it('renders verified trainers in FindTrainersPage and enables selecting trainers in Compare tray', async () => {
    vi.spyOn(publicApi, 'listSkills').mockResolvedValue([
      {
        id: 'cat-1',
        name: 'Backend',
        slug: 'backend',
        description: null,
        skills: [{ id: 'sk-1', name: 'Node.js', slug: 'nodejs', trainerCount: 2 }],
      },
    ]);
    vi.spyOn(publicApi, 'listTrainers').mockResolvedValue({
      items: [sampleTrainerA, sampleTrainerB],
      meta: { page: 1, limit: 12, total: 2, totalPages: 1 },
    });

    renderWithQuery(<FindTrainersPage />, ['/trainers']);

    await waitFor(() => {
      expect(screen.getByText('Vineetha Busireddy')).toBeTruthy();
      expect(screen.getByText('Rohan Mehta')).toBeTruthy();
    });

    const compareButtons = screen.getAllByRole('button', { name: /Compare$/i });
    fireEvent.click(compareButtons[0]);
    fireEvent.click(compareButtons[1]);

    expect(screen.getByRole('button', { name: 'Compare (2)' })).toBeTruthy();
  });

  it('prompts unauthenticated visitors to Sign In or Register when clicking Request Booking on TrainerPublicDetailPage', async () => {
    const detail: PublicTrainerDetail = {
      ...sampleTrainerA,
      bio: 'Architecting scalable Node.js backends.',
      onlinePlatforms: ['Zoom'],
      onlineTimingNotes: 'Evenings IST',
      primaryTimeZone: 'Asia/Kolkata',
      primaryTimeZoneShort: 'IST',
      travelAvailable: true,
      maxTravelDistanceKm: 15,
      experiences: [],
      certifications: [],
      approvedDemos: [
        {
          id: 'demo-1',
          title: 'Event Loop Deep Dive',
          description: 'Understand Node event loop internals.',
          videoUrl: 'https://cdn.example.com/demo.mp4',
          durationSeconds: 180,
          skillId: 'sk-1',
          skillName: 'Node.js',
          categoryId: 'cat-1',
          categoryName: 'Backend',
          trainerId: 'trainer-1',
          trainerName: 'Vineetha Busireddy',
          trainerHeadline: sampleTrainerA.headline,
          trainerPhotoUrl: null,
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      offerings: [
        {
          id: 'off-1',
          trainerSkillId: 'ts-1',
          skillId: 'sk-1',
          skillName: 'Node.js',
          trainingMode: 'ONLINE',
          trainingType: 'ONE_TO_ONE',
          title: '1-on-1 Backend Mastery',
          description: null,
          courseDurationValue: 4,
          courseDurationUnit: 'WEEKS',
          totalSessions: 12,
          price: 9000,
          currency: 'INR',
          minBatchSize: 1,
          maxBatchSize: 1,
          hasApprovedDemo: true,
        },
      ],
      availabilityRules: [],
      upcomingSlots: [],
      reviews: [],
    };

    vi.spyOn(publicApi, 'getTrainerDetail').mockResolvedValue(detail);

    renderWithQuery(
      <Routes>
        <Route path="/trainers/:id" element={<TrainerPublicDetailPage />} />
      </Routes>,
      ['/trainers/trainer-1'],
    );

    await waitFor(() => {
      expect(screen.getByText('Event Loop Deep Dive')).toBeTruthy();
      expect(screen.getByText('1-on-1 Backend Mastery')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Request Booking' }));

    expect(screen.getByText('Sign In to Request Booking')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign In to Continue' })).toBeTruthy();
  });

  it('renders side-by-side and mobile comparison views in CompareTrainersPage', async () => {
    const detailA: PublicTrainerDetail = {
      ...sampleTrainerA,
      bio: null,
      onlinePlatforms: [],
      onlineTimingNotes: null,
      primaryTimeZone: 'Asia/Kolkata',
      primaryTimeZoneShort: 'IST',
      travelAvailable: false,
      maxTravelDistanceKm: null,
      experiences: [],
      certifications: [],
      approvedDemos: [],
      offerings: [],
      availabilityRules: [],
      upcomingSlots: [],
      reviews: [],
    };
    const detailB: PublicTrainerDetail = { ...detailA, ...sampleTrainerB };

    vi.spyOn(publicApi, 'getTrainerDetail')
      .mockResolvedValueOnce(detailA)
      .mockResolvedValueOnce(detailB);

    renderWithQuery(<CompareTrainersPage />, ['/trainers/compare?ids=trainer-1,trainer-2']);

    await waitFor(() => {
      expect(screen.getAllByText('Vineetha Busireddy').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Rohan Mehta').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders HomePage split-visual hero, showcase images, and quick search', async () => {
    vi.spyOn(publicApi, 'listSkills').mockResolvedValue([]);
    vi.spyOn(publicApi, 'listTrainers').mockResolvedValue({
      items: [sampleTrainerA],
      meta: { page: 1, limit: 3, total: 1, totalPages: 1 },
    });

    renderWithQuery(<HomePage />, ['/']);

    expect(screen.getByText(/Discover Verified Trainers\./i)).toBeTruthy();
    expect(screen.getByAltText(/Senior technical trainer conducting an interactive live hybrid/i)).toBeTruthy();
    expect(screen.getByAltText(/Learner attending a 1-on-1 live online technical mentoring/i)).toBeTruthy();
    expect(screen.getByAltText(/Corporate engineering team collaborating/i)).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('Vineetha Busireddy')).toBeTruthy();
    });
  });
});
