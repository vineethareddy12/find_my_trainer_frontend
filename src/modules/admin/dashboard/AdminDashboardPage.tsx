import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  GraduationCap,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  ErrorState,
  LoadingSkeleton,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../../../shared/components';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

interface TrainerProgressSummary {
  id: string;
  fullName: string;
  email: string;
  accountStatus: string;
  isPublished: boolean;
  profileCompletionPct: number;
  onboardingProgress: {
    profileDetailsDone: boolean;
    skillsDone: boolean;
    demoUploadedDone: boolean;
    demoApprovedDone: boolean;
    modesDone: boolean;
    offeringsDone: boolean;
    availabilityDone: boolean;
    completedStepsCount: number;
    totalStepsCount: number;
    nextPendingStep: string;
  };
}

interface AdminDashboardOverview {
  totalUsers: number;
  activeUsers: number;
  totalTrainers: number;
  publishedTrainers: number;
  pendingTrainerApprovals: number;
  pendingDemoReviews: number;
  totalApplicants: number;
  recentAuditCount: number;
  activeOfferingsCount: number;
  activeSchedulesCount: number;
  bookableSlotsCount: number;
  trainerProgressList: TrainerProgressSummary[];
}

export const AdminDashboardPage: React.FC = () => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin', 'dashboard-overview'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminDashboardOverview>>(
        '/admin/dashboard-overview',
      );
      return res.data.data;
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Central governance overview across trainer onboarding progress, offerings, schedules, demo verification, and RBAC."
        breadcrumbs={[{ label: 'Admin' }, { label: 'Dashboard' }]}
        actions={
          <div className="flex flex-col sm:flex-row gap-2">
            <Link to="/admin/trainers">
              <Button className="w-full sm:w-auto">Review Trainers</Button>
            </Link>
            <Link to="/admin/settings">
              <Button variant="outline" className="w-full sm:w-auto">
                Manage RBAC &amp; Settings
              </Button>
            </Link>
          </div>
        }
      />

      {isLoading ? (
        <LoadingSkeleton rows={4} variant="card" />
      ) : error ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Registered Trainers"
              value={data?.totalTrainers ?? 0}
              subtitle={`${data?.publishedTrainers ?? 0} published • ${data?.pendingTrainerApprovals ?? 0} awaiting approval`}
              icon={<GraduationCap className="h-5 w-5" />}
              to="/admin/trainers"
            />
            <StatCard
              title="Pending Demo Videos"
              value={data?.pendingDemoReviews ?? 0}
              subtitle="Click to review submitted teaching clips"
              icon={<Video className="h-5 w-5" />}
              to="/admin/trainers"
            />
            <StatCard
              title="Active Course Offerings"
              value={data?.activeOfferingsCount ?? 0}
              subtitle="Courses & batch formats across trainers"
              icon={<BookOpen className="h-5 w-5" />}
              to="/admin/training"
            />
            <StatCard
              title="Upcoming Open Slots"
              value={data?.bookableSlotsCount ?? 0}
              subtitle={`${data?.activeSchedulesCount ?? 0} active weekly schedule rules`}
              icon={<Calendar className="h-5 w-5" />}
              to="/admin/availability"
            />
            <StatCard
              title="Platform Accounts"
              value={data?.totalUsers ?? 0}
              subtitle={`${data?.activeUsers ?? 0} verified active • ${data?.totalApplicants ?? 0} applicants`}
              icon={<Users className="h-5 w-5" />}
              to="/admin/settings?tab=users"
            />
            <StatCard
              title="Audit Trail Events"
              value={data?.recentAuditCount ?? 0}
              subtitle="Recorded governance & RBAC actions"
              icon={<ClipboardList className="h-5 w-5" />}
              to="/admin/settings?tab=audit"
            />
          </div>

          {/* Live Trainer Onboarding Progress Tracker */}
          <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-3">
              <div>
                <h2 className="text-base font-semibold text-brand-text">
                  Trainer Onboarding Progress Tracker
                </h2>
                <p className="text-xs text-brand-muted">
                  See exactly which onboarding stages each trainer has completed and what step is pending next.
                </p>
              </div>
              <Link to="/admin/trainers">
                <Button size="sm" variant="outline">
                  View All Trainers
                </Button>
              </Link>
            </div>

            {(data?.trainerProgressList?.length ?? 0) === 0 ? (
              <p className="text-sm text-brand-muted">No trainers registered yet.</p>
            ) : (
              <div className="space-y-3">
                {data!.trainerProgressList.map((tr) => {
                  const p = tr.onboardingProgress;
                  const chips = [
                    { label: 'Profile', done: p.profileDetailsDone },
                    { label: 'Skills', done: p.skillsDone },
                    { label: 'Demo', done: p.demoUploadedDone },
                    { label: 'Modes', done: p.modesDone },
                    { label: 'Offerings', done: p.offeringsDone },
                    { label: 'Availability', done: p.availabilityDone },
                  ];
                  return (
                    <div
                      key={tr.id}
                      className="rounded-control border border-brand-border bg-brand-light/30 p-4 space-y-3"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-sm text-brand-text">{tr.fullName}</p>
                            <StatusBadge status={tr.accountStatus} />
                            <StatusBadge status={tr.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />
                          </div>
                          <p className="text-xs text-brand-muted break-all">{tr.email}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <div className="w-40 space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-brand-muted">
                                {p.completedStepsCount}/{p.totalStepsCount} steps
                              </span>
                              <span className="font-semibold text-brand-primary tabular-nums">
                                {tr.profileCompletionPct}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-brand-border overflow-hidden">
                              <div
                                className="h-full bg-brand-primary rounded-full transition-all"
                                style={{ width: `${tr.profileCompletionPct}%` }}
                              />
                            </div>
                          </div>
                          <Link to={`/admin/trainers/${tr.id}`}>
                            <Button size="sm" variant="outline" icon={<Eye className="h-3.5 w-3.5" />}>
                              Inspect
                            </Button>
                          </Link>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {chips.map((c) => (
                          <span
                            key={c.label}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                              c.done
                                ? 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
                                : 'bg-white text-brand-muted border-brand-border'
                            }`}
                          >
                            {c.done ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {c.label}
                          </span>
                        ))}
                        <Badge variant={p.completedStepsCount === p.totalStepsCount ? 'success' : 'warning'}>
                          Next: {p.nextPendingStep}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-card border border-brand-border bg-white p-5 space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand-primary" />
              <h2 className="text-base font-semibold text-brand-text">
                Two-Stage Trainer Verification Active
              </h2>
            </div>
            <p className="text-sm text-brand-muted leading-relaxed">
              Review pending trainer registrations in{' '}
              <Link to="/admin/trainers" className="font-semibold text-brand-primary hover:underline">
                Trainer Management
              </Link>
              , inspect professional profiles and skill-wise demo videos independently, and publish
              verified trainers only after all requirements pass.
            </p>
          </div>
        </>
      )}
    </div>
  );
};
