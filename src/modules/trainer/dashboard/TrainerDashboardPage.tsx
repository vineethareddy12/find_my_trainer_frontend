import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Award, BookOpen, Calendar, CheckCircle2, Clock, Laptop, ShieldCheck, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Button,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../../shared/components';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { useAuthStore } from '../../../shared/stores/authStore';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

interface TrainerDashboardSummary {
  accountStatus: string;
  accountReviewNotes: string | null;
  profileApprovalStatus: string;
  profileReviewNotes: string | null;
  isPublished: boolean;
  profileCompletionPct: number;
  city: string | null;
  primaryExpertise: string | null;
  totalSkills: number;
  approvedDemos: number;
  pendingDemos: number;
  rejectedDemos: number;
  modesConfigured: boolean;
  onlineEnabled: boolean;
  offlineEnabled: boolean;
  activeOfferingsCount: number;
  activeRulesCount: number;
  upcomingSlotsCount: number;
  profileDetailsComplete: boolean;
}

export const TrainerDashboardPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['trainer', 'dashboard'],
    refetchInterval: 5000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerDashboardSummary>>(
        '/trainer/dashboard',
      );
      return res.data.data;
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.fullName || 'Trainer'}`}
        description="Complete your professional profile, add skills, and upload per-skill demo videos for Admin verification."
        breadcrumbs={[{ label: 'Trainer' }, { label: 'Dashboard' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {data && <StatusBadge status={data.accountStatus} />}
            {data && <StatusBadge status={data.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />}
          </div>
        }
      />

      {isLoading ? (
        <LoadingSkeleton rows={4} variant="card" />
      ) : error ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <>
          {/* Account Approval Gate Notice */}
          {data && data.accountStatus !== 'APPROVED' && (
            <div className="rounded-card border border-[#FDE68A] bg-[#FEF3C7]/60 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-[#B45309] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#92400E]">
                    Account Status: {data.accountStatus.replace(/_/g, ' ')}
                  </p>
                  <p className="text-xs text-[#78350F] leading-relaxed">
                    {data.accountStatus === 'PENDING_APPROVAL'
                      ? 'You can complete My Profile (bio, photo, work experience, certifications, and documents) right now while Admin reviews your account. Skills, Demo Videos, Offerings, Availability, and Bookings remain disabled and will unlock automatically after Admin approval.'
                      : data.accountStatus === 'MORE_INFO_REQUIRED'
                        ? 'Admin requested additional information. Please update your profile, experience, certifications & documents in My Profile. Remaining sections unlock once approved.'
                        : 'Your trainer account is currently not active for onboarding.'}
                  </p>
                  {data.accountReviewNotes && (
                    <p className="text-xs font-medium text-[#92400E] pt-1">
                      Admin remarks: {data.accountReviewNotes}
                    </p>
                  )}
                </div>
              </div>
              {(data.accountStatus === 'PENDING_APPROVAL' ||
                data.accountStatus === 'MORE_INFO_REQUIRED') && (
                <Link to="/trainer/profile" className="shrink-0 w-full sm:w-auto">
                  <Button size="sm" className="w-full sm:w-auto">
                    Complete Profile Now
                  </Button>
                </Link>
              )}
            </div>
          )}

          {/* Profile Completion Banner */}
          <div className="rounded-card border border-brand-border bg-brand-light p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-brand-text">
                  Profile Readiness ({data?.profileCompletionPct ?? 0}%)
                </h2>
                <p className="text-xs text-brand-muted">
                  Complete all profile sections (45%), skills &amp; approved demos (25%), and delivery modes, offerings &amp; weekly availability (30%).
                </p>
              </div>
              <Link to="/trainer/profile">
                <Button size="sm" className="w-full sm:w-auto">
                  Update My Profile
                </Button>
              </Link>
            </div>
            <div className="h-2.5 w-full rounded-full bg-brand-border overflow-hidden">
              <div
                className="h-full bg-brand-primary rounded-full transition-all duration-300"
                style={{ width: `${data?.profileCompletionPct ?? 0}%` }}
              />
            </div>
          </div>

          {/* KPI Cards (Live Phase 2 + Phase 3 Data — clickable to jump to each setup section) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Account Status"
              value={data?.accountStatus.replace(/_/g, ' ') ?? 'PENDING'}
              subtitle={`Profile verification: ${data?.profileApprovalStatus ?? 'PENDING'}`}
              icon={<ShieldCheck className="h-5 w-5" />}
              to="/trainer/profile"
            />
            <StatCard
              title="My Teaching Skills"
              value={data?.totalSkills ?? 0}
              subtitle={data?.accountStatus === 'APPROVED' ? 'Manage advertised technologies' : 'Unlocks after Stage-1 approval'}
              icon={<Award className="h-5 w-5" />}
              to={data?.accountStatus === 'APPROVED' ? '/trainer/skills' : '/trainer/profile'}
            />
            <StatCard
              title="Approved Demos"
              value={data?.approvedDemos ?? 0}
              subtitle={`${data?.pendingDemos ?? 0} pending • ${data?.rejectedDemos ?? 0} rejected`}
              icon={<Video className="h-5 w-5" />}
              to={data?.accountStatus === 'APPROVED' ? '/trainer/demos' : '/trainer/profile'}
            />
            <StatCard
              title="Marketplace Visibility"
              value={data?.isPublished ? 'Live' : 'Hidden'}
              subtitle="Published by Admin after verification"
              icon={<CheckCircle2 className="h-5 w-5" />}
              to="/trainer/profile"
            />
            <StatCard
              title="Delivery Modes"
              value={
                data?.modesConfigured
                  ? [data.onlineEnabled ? 'Online' : null, data.offlineEnabled ? 'Offline' : null]
                      .filter(Boolean)
                      .join(' + ') || 'Disabled'
                  : 'Not Set'
              }
              subtitle="Configured teaching channels"
              icon={<Laptop className="h-5 w-5" />}
              to={data?.accountStatus === 'APPROVED' ? '/trainer/offerings' : '/trainer/profile'}
            />
            <StatCard
              title="Active Offerings"
              value={data?.activeOfferingsCount ?? 0}
              subtitle="Courses & batch formats"
              icon={<BookOpen className="h-5 w-5" />}
              to={data?.accountStatus === 'APPROVED' ? '/trainer/offerings' : '/trainer/profile'}
            />
            <StatCard
              title="Weekly Schedule Rules"
              value={data?.activeRulesCount ?? 0}
              subtitle="Active weekly teaching hours"
              icon={<Clock className="h-5 w-5" />}
              to={data?.accountStatus === 'APPROVED' ? '/trainer/availability' : '/trainer/profile'}
            />
            <StatCard
              title="Open Bookable Slots"
              value={data?.upcomingSlotsCount ?? 0}
              subtitle="Upcoming available sessions"
              icon={<Calendar className="h-5 w-5" />}
              to={data?.accountStatus === 'APPROVED' ? '/trainer/availability' : '/trainer/profile'}
            />
          </div>

          {/* Live Onboarding Checklist */}
          <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
            <h3 className="text-base font-semibold text-brand-text">Live Onboarding Checklist</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {[
                {
                  to: '/trainer/profile',
                  label: '1. Profile & Docs',
                  done: Boolean(data?.profileDetailsComplete),
                  locked: false,
                },
                {
                  to: '/trainer/skills',
                  label: '2. Add Skills',
                  done: (data?.totalSkills ?? 0) > 0,
                  locked: data?.accountStatus !== 'APPROVED',
                },
                {
                  to: '/trainer/demos',
                  label: '3. Skill Demos',
                  done: (data?.approvedDemos ?? 0) > 0,
                  locked: data?.accountStatus !== 'APPROVED',
                  sub:
                    (data?.approvedDemos ?? 0) === 0 && (data?.pendingDemos ?? 0) > 0
                      ? 'Pending review'
                      : undefined,
                },
                {
                  to: '/trainer/offerings',
                  label: '4. Modes & Offerings',
                  done: Boolean(data?.modesConfigured && (data?.activeOfferingsCount ?? 0) > 0),
                  locked: data?.accountStatus !== 'APPROVED',
                },
                {
                  to: '/trainer/availability',
                  label: '5. Availability',
                  done: (data?.activeRulesCount ?? 0) > 0,
                  locked: data?.accountStatus !== 'APPROVED',
                },
              ].map((step) =>
                step.locked ? (
                  <div
                    key={step.to}
                    aria-disabled="true"
                    className="rounded-control border border-brand-border bg-brand-light/30 p-3 flex flex-col justify-between gap-2 opacity-60 cursor-not-allowed"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-brand-muted">{step.label}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                        Locked
                      </span>
                    </div>
                  </div>
                ) : (
                  <Link
                    key={step.to}
                    to={step.to}
                    className={`rounded-control border p-3 flex flex-col justify-between gap-2 transition-colors ${
                      step.done
                        ? 'border-[#BBF7D0] bg-[#DCFCE7]/40 hover:bg-[#DCFCE7]/70'
                        : 'border-brand-border bg-brand-light/40 hover:border-brand-primary'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-brand-text">{step.label}</span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          step.done
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {step.done ? 'Done' : step.sub || 'Pending'}
                      </span>
                    </div>
                  </Link>
                ),
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
