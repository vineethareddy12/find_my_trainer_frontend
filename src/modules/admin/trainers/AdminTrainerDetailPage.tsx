import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, CheckCircle2, ExternalLink, FileText, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  ErrorState,
  LoadingSkeleton,
  Modal,
  PageHeader,
  StatusBadge,
  Switch,
  Textarea,
  VideoPlayer,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import { formatDate } from '../../../shared/utils/formatters';

interface TrainerDetail {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  headline: string | null;
  bio: string | null;
  primaryExpertise: string | null;
  totalExperienceYears: number;
  photoUrl: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  languages: string[];
  accountStatus: string;
  accountReviewNotes: string | null;
  profileApprovalStatus: string;
  profileReviewNotes: string | null;
  isPublished: boolean;
  profileCompletionPct: number;
  onboardingProgress?: {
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
  modeSetting?: {
    onlineEnabled: boolean;
    onlinePlatforms: string[];
    primaryTimeZone: string;
    offlineEnabled: boolean;
    offlineCities: string[];
    preferredLocations: string[];
    travelAvailable: boolean;
    maxTravelDistanceKm: number | null;
  } | null;
  offerings?: Array<{
    id: string;
    title: string;
    skillName: string;
    trainingMode: string;
    trainingType: string;
    price: number;
    currency: string;
    minBatchSize: number;
    maxBatchSize: number;
    totalSessions: number;
    isActive: boolean;
  }>;
  availabilityRules?: Array<{
    id: string;
    skillName: string;
    offeringTitle: string | null;
    trainingMode: string;
    daysOfWeek: string[];
    startTime: string;
    endTime: string;
    timeZone: string;
    capacity: number;
    isActive: boolean;
  }>;
  experiences: Array<{
    id: string;
    organization: string;
    roleTitle: string;
    startDate: string;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
  }>;
  certifications: Array<{
    id: string;
    title: string;
    issuingBody: string;
    issueDate: string | null;
    credentialId: string | null;
    certificateFileUrl: string | null;
  }>;
  documents: Array<{
    id: string;
    documentType: string;
    fileName: string;
    fileUrl: string;
  }>;
  skills: Array<{
    id: string;
    skillName: string;
    categoryName: string;
    proficiencyLevel: string;
    yearsExperience: number;
    description: string | null;
    demoVideos: Array<{
      id: string;
      title: string;
      description: string | null;
      videoUrl: string;
      reviewStatus: string;
      reviewNotes: string | null;
    }>;
  }>;
}

export const AdminTrainerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  // Modal state for reason/notes on account, profile, or demo actions
  const [modalAction, setModalAction] = useState<{
    kind: 'ACCOUNT' | 'PROFILE' | 'DEMO';
    targetId: string;
    decision: string;
    title: string;
  } | null>(null);
  const [notes, setNotes] = useState('');

  const detailQuery = useQuery({
    queryKey: ['admin', 'trainer', id],
    enabled: Boolean(id),
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<TrainerDetail>>(`/admin/trainers/${id}`);
      return res.data.data;
    },
  });

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin', 'trainer', id] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'trainers'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-overview'] }),
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
    ]);
  };

  const accountMutation = useMutation({
    mutationFn: (payload: { decision: string; notes?: string }) =>
      apiClient.post(`/admin/trainers/${id}/account-decision`, payload),
    onSuccess: () => {
      showToast('Account status updated', 'success');
      setModalAction(null);
      setNotes('');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const profileMutation = useMutation({
    mutationFn: (payload: { decision: string; notes?: string }) =>
      apiClient.post(`/admin/trainers/${id}/profile-decision`, payload),
    onSuccess: () => {
      showToast('Profile verification updated', 'success');
      setModalAction(null);
      setNotes('');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const demoMutation = useMutation({
    mutationFn: ({ demoId, decision, reviewNotes }: { demoId: string; decision: string; reviewNotes?: string }) =>
      apiClient.patch(`/admin/demos/${demoId}/review`, { decision, notes: reviewNotes }),
    onSuccess: () => {
      showToast('Demo review saved', 'success');
      setModalAction(null);
      setNotes('');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const publishMutation = useMutation({
    mutationFn: (isPublished: boolean) =>
      apiClient.patch(`/admin/trainers/${id}/publish`, { isPublished }),
    onSuccess: (_res, val) => {
      showToast(val ? 'Trainer published to marketplace' : 'Trainer unpublished', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const suspendMutation = useMutation({
    mutationFn: (suspend: boolean) =>
      apiClient.patch(`/admin/trainers/${id}/status`, { suspend }),
    onSuccess: (_res, val) => {
      showToast(val ? 'Trainer suspended' : 'Trainer reactivated', 'success');
      refreshAll();
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  if (detailQuery.isLoading) return <LoadingSkeleton rows={6} />;
  if (detailQuery.error || !detailQuery.data) {
    return (
      <ErrorState
        message={getApiErrorMessage(detailQuery.error, 'Trainer not found')}
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const trainer = detailQuery.data;

  const submitModal = () => {
    if (!modalAction) return;
    if (modalAction.kind === 'ACCOUNT') {
      accountMutation.mutate({ decision: modalAction.decision, notes: notes || undefined });
    } else if (modalAction.kind === 'PROFILE') {
      profileMutation.mutate({ decision: modalAction.decision, notes: notes || undefined });
    } else {
      demoMutation.mutate({
        demoId: modalAction.targetId,
        decision: modalAction.decision,
        reviewNotes: notes || undefined,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={trainer.fullName}
        description={trainer.headline || trainer.primaryExpertise || trainer.email}
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'Trainers', to: '/admin/trainers' },
          { label: trainer.fullName },
        ]}
        actions={
          <Link to="/admin/trainers">
            <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />}>
              Back to Trainers
            </Button>
          </Link>
        }
      />

      {/* Onboarding Progress Tracker */}
      {trainer.onboardingProgress && (
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-brand-text">
                Trainer Onboarding Progress ({trainer.profileCompletionPct}%)
              </h2>
              <p className="text-xs text-brand-muted">
                Completed {trainer.onboardingProgress.completedStepsCount} of{' '}
                {trainer.onboardingProgress.totalStepsCount} setup steps · Next pending:{' '}
                <strong className="text-brand-primary">
                  {trainer.onboardingProgress.nextPendingStep}
                </strong>
              </p>
            </div>
            <Badge
              variant={
                trainer.onboardingProgress.completedStepsCount ===
                trainer.onboardingProgress.totalStepsCount
                  ? 'success'
                  : 'warning'
              }
            >
              {trainer.onboardingProgress.completedStepsCount}/
              {trainer.onboardingProgress.totalStepsCount} Complete
            </Badge>
          </div>
          <div className="h-2.5 w-full rounded-full bg-brand-border overflow-hidden">
            <div
              className="h-full bg-brand-primary rounded-full"
              style={{ width: `${trainer.profileCompletionPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
            {[
              { label: '1. Profile & Docs', done: trainer.onboardingProgress.profileDetailsDone },
              { label: '2. Skills Added', done: trainer.onboardingProgress.skillsDone },
              { label: '3. Demo Uploaded', done: trainer.onboardingProgress.demoUploadedDone },
              { label: '4. Delivery Modes', done: trainer.onboardingProgress.modesDone },
              { label: '5. Offerings', done: trainer.onboardingProgress.offeringsDone },
              { label: '6. Availability', done: trainer.onboardingProgress.availabilityDone },
            ].map((s) => (
              <div
                key={s.label}
                className={`rounded-control border px-2.5 py-2 font-medium ${
                  s.done
                    ? 'border-[#BBF7D0] bg-[#DCFCE7]/60 text-[#15803D]'
                    : 'border-brand-border bg-brand-light/40 text-brand-muted'
                }`}
              >
                <span className="block truncate">{s.label}</span>
                <span className="text-[11px]">{s.done ? 'Completed' : 'Pending'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top Verification Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Stage 1: Account Approval */}
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-brand-text">Stage 1: Account Approval</h2>
            <StatusBadge status={trainer.accountStatus} />
          </div>
          {trainer.accountReviewNotes && (
            <p className="text-xs text-brand-muted bg-brand-light p-2.5 rounded-control border border-brand-border">
              Notes: {trainer.accountReviewNotes}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Button
              size="sm"
              onClick={() => accountMutation.mutate({ decision: 'APPROVED' })}
              loading={accountMutation.isPending}
              icon={<CheckCircle2 className="h-4 w-4" />}
            >
              Approve Account
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                setModalAction({
                  kind: 'ACCOUNT',
                  targetId: trainer.id,
                  decision: 'MORE_INFO_REQUIRED',
                  title: 'Request Additional Information',
                })
              }
            >
              Request More Info
            </Button>
            <Button
              size="sm"
              variant="danger"
              icon={<XCircle className="h-4 w-4" />}
              onClick={() =>
                setModalAction({
                  kind: 'ACCOUNT',
                  targetId: trainer.id,
                  decision: 'REJECTED',
                  title: 'Reject Trainer Account',
                })
              }
            >
              Reject Account
            </Button>
          </div>
        </div>

        {/* Stage 2: Profile Verification */}
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-brand-text">Stage 2: Profile Verification</h2>
            <StatusBadge status={trainer.profileApprovalStatus} />
          </div>
          <p className="text-xs text-brand-muted tabular-nums">
            Profile completion: <strong className="text-brand-text">{trainer.profileCompletionPct}%</strong>
          </p>
          {trainer.profileReviewNotes && (
            <p className="text-xs text-brand-muted bg-brand-light p-2.5 rounded-control border border-brand-border">
              Notes: {trainer.profileReviewNotes}
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Button
              size="sm"
              onClick={() => profileMutation.mutate({ decision: 'APPROVED' })}
              loading={profileMutation.isPending}
              icon={<CheckCircle2 className="h-4 w-4" />}
            >
              Approve Profile
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setModalAction({
                  kind: 'PROFILE',
                  targetId: trainer.id,
                  decision: 'REJECTED',
                  title: 'Reject Profile Verification',
                })
              }
            >
              Reject Profile
            </Button>
          </div>
        </div>

        {/* Publication & Suspension */}
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-brand-text">Publication &amp; Status</h2>
            <StatusBadge status={trainer.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />
          </div>

          {(() => {
            const checklist = [
              { label: 'Stage 1: Account Approved', ready: trainer.accountStatus === 'APPROVED' },
              { label: 'Stage 2: Profile Verified', ready: trainer.profileApprovalStatus === 'APPROVED' },
              { label: 'Skills Added', ready: trainer.skills.length > 0 },
              {
                label: 'Approved Skill Demo',
                ready:
                  trainer.onboardingProgress?.demoApprovedDone ??
                  trainer.skills.some((s) =>
                    s.demoVideos.some((d) => d.reviewStatus === 'APPROVED'),
                  ),
              },
              { label: 'Delivery Modes Configured', ready: Boolean(trainer.modeSetting) },
              {
                label: 'Active Training Offering',
                ready: Boolean(trainer.offerings?.some((o) => o.isActive)),
              },
              {
                label: 'Active Availability Schedule',
                ready: Boolean(trainer.availabilityRules?.some((r) => r.isActive)),
              },
            ];
            const pendingItems = checklist.filter((item) => !item.ready);

            return (
              <div className="rounded-control border border-brand-border bg-brand-light/40 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-brand-text">Publish Readiness Checklist</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      pendingItems.length === 0 ? 'text-[#15803D]' : 'text-[#B45309]'
                    }`}
                  >
                    {checklist.length - pendingItems.length}/{checklist.length} Ready
                  </span>
                </div>
                <ul className="space-y-1 text-xs">
                  {checklist.map((item) => (
                    <li key={item.label} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-brand-text truncate">
                        {item.ready ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
                        ) : (
                          <AlertCircle className="h-3.5 w-3.5 text-[#D97706] shrink-0" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          item.ready ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {item.ready ? 'Ready' : 'Pending'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })()}

          <Switch
            label="Publish Trainer Publicly"
            description="All 7 readiness checklist items above must be Ready before publishing."
            checked={trainer.isPublished}
            disabled={publishMutation.isPending}
            onChange={(val) => publishMutation.mutate(val)}
          />
          <div className="pt-2 border-t border-brand-border">
            <Button
              size="sm"
              variant={trainer.accountStatus === 'SUSPENDED' ? 'primary' : 'outline'}
              fullWidth
              loading={suspendMutation.isPending}
              onClick={() => suspendMutation.mutate(trainer.accountStatus !== 'SUSPENDED')}
            >
              {trainer.accountStatus === 'SUSPENDED' ? 'Reactivate Trainer' : 'Suspend Trainer'}
            </Button>
          </div>
        </div>
      </div>

      {/* Professional Profile Details */}
      <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar src={trainer.photoUrl} name={trainer.fullName} size="xl" />
          <div className="space-y-1 min-w-0">
            <h3 className="text-lg font-semibold text-brand-text">{trainer.fullName}</h3>
            <p className="text-sm text-brand-muted break-all">
              {trainer.email} {trainer.phone ? `• ${trainer.phone}` : ''}
            </p>
            <p className="text-xs text-brand-muted">
              {[trainer.city, trainer.state, trainer.country].filter(Boolean).join(', ') || 'Location not set'}{' '}
              • {trainer.totalExperienceYears} yrs experience
            </p>
            {trainer.languages.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {trainer.languages.map((lang) => (
                  <Badge key={lang} variant="neutral">
                    {lang}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
        {trainer.bio && (
          <div className="pt-3 border-t border-brand-border">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-brand-muted mb-1">
              Professional Bio
            </h4>
            <p className="text-sm text-brand-text whitespace-pre-line leading-relaxed">{trainer.bio}</p>
          </div>
        )}
      </div>

      {/* Modes, Offerings & Availability Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-2.5 text-xs">
          <h3 className="text-sm font-semibold text-brand-text">Delivery Modes</h3>
          {!trainer.modeSetting ? (
            <p className="text-brand-muted">Not configured yet.</p>
          ) : (
            <div className="space-y-1.5">
              <p>
                <strong>Online:</strong>{' '}
                {trainer.modeSetting.onlineEnabled
                  ? `Enabled (${trainer.modeSetting.onlinePlatforms.join(', ') || 'No platforms'})`
                  : 'Disabled'}
              </p>
              <p>
                <strong>Timezone:</strong> {trainer.modeSetting.primaryTimeZone}
              </p>
              <p>
                <strong>Offline:</strong>{' '}
                {trainer.modeSetting.offlineEnabled
                  ? `${trainer.modeSetting.offlineCities.join(', ') || 'No city'} (${trainer.modeSetting.preferredLocations.join(', ') || 'All areas'})`
                  : 'Disabled'}
              </p>
            </div>
          )}
        </div>

        <div className="rounded-card border border-brand-border bg-white p-5 space-y-2.5 text-xs">
          <h3 className="text-sm font-semibold text-brand-text">
            Training Offerings ({trainer.offerings?.length ?? 0})
          </h3>
          {(trainer.offerings?.length ?? 0) === 0 ? (
            <p className="text-brand-muted">No course offerings created yet.</p>
          ) : (
            <div className="space-y-2">
              {trainer.offerings!.map((o) => (
                <div key={o.id} className="rounded-control border border-brand-border bg-brand-light/40 p-2.5">
                  <p className="font-semibold text-brand-text">{o.title}</p>
                  <p className="text-brand-primary tabular-nums">
                    {o.skillName} · {o.trainingMode} · {o.currency} {o.price.toLocaleString()} ({o.minBatchSize}–{o.maxBatchSize} seats)
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-card border border-brand-border bg-white p-5 space-y-2.5 text-xs">
          <h3 className="text-sm font-semibold text-brand-text">
            Weekly Schedules ({trainer.availabilityRules?.length ?? 0})
          </h3>
          {(trainer.availabilityRules?.length ?? 0) === 0 ? (
            <p className="text-brand-muted">No availability rules created yet.</p>
          ) : (
            <div className="space-y-2">
              {trainer.availabilityRules!.map((r) => (
                <div key={r.id} className="rounded-control border border-brand-border bg-brand-light/40 p-2.5">
                  <p className="font-semibold text-brand-text">
                    {r.skillName} ({r.trainingMode})
                  </p>
                  <p className="text-brand-primary tabular-nums">
                    {r.daysOfWeek.join(', ')} · {r.startTime}–{r.endTime} ({r.timeZone})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Skill-wise Demo Videos Review */}
      <div className="rounded-card border border-brand-border bg-white p-5 space-y-4">
        <h3 className="text-base font-semibold text-brand-text">
          Skills &amp; Demo Video Review ({trainer.skills.length})
        </h3>
        {trainer.skills.length === 0 ? (
          <p className="text-sm text-brand-muted">No skills added yet.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {trainer.skills.map((s) => (
              <div key={s.id} className="rounded-card border border-brand-border bg-brand-light/40 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-brand-text">{s.skillName}</h4>
                    <p className="text-xs text-brand-muted">
                      {s.categoryName} • {s.proficiencyLevel} • {s.yearsExperience} yrs
                    </p>
                  </div>
                </div>
                {s.description && <p className="text-xs text-brand-text">{s.description}</p>}

                {s.demoVideos.length === 0 ? (
                  <p className="text-xs text-[#B45309] font-medium">No demo video uploaded for this skill.</p>
                ) : (
                  s.demoVideos.map((demo) => (
                    <div key={demo.id} className="rounded-control border border-brand-border bg-white p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-brand-text truncate">{demo.title}</p>
                        <StatusBadge status={demo.reviewStatus} />
                      </div>
                      <VideoPlayer src={demo.videoUrl} title={demo.title} />
                      {demo.reviewNotes && (
                        <p className="text-xs text-brand-muted">Review notes: {demo.reviewNotes}</p>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() =>
                            demoMutation.mutate({ demoId: demo.id, decision: 'APPROVED' })
                          }
                        >
                          Approve Demo
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() =>
                            setModalAction({
                              kind: 'DEMO',
                              targetId: demo.id,
                              decision: 'REJECTED',
                              title: `Reject Demo: ${demo.title}`,
                            })
                          }
                        >
                          Reject Demo
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Experience, Certifications & Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-card border border-brand-border bg-white p-5 space-y-3">
          <h3 className="text-base font-semibold text-brand-text">
            Experience ({trainer.experiences.length})
          </h3>
          {trainer.experiences.length === 0 ? (
            <p className="text-sm text-brand-muted">No experience entries added.</p>
          ) : (
            <div className="space-y-3">
              {trainer.experiences.map((exp) => (
                <div key={exp.id} className="border-b border-brand-border pb-2.5 last:border-b-0 last:pb-0">
                  <p className="text-sm font-medium text-brand-text">{exp.roleTitle}</p>
                  <p className="text-xs text-brand-primary">{exp.organization}</p>
                  <p className="text-xs text-brand-muted">
                    {formatDate(exp.startDate)} – {exp.isCurrent ? 'Present' : formatDate(exp.endDate)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-card border border-brand-border bg-white p-5 space-y-3">
          <h3 className="text-base font-semibold text-brand-text">
            Certifications &amp; Documents ({trainer.certifications.length + trainer.documents.length})
          </h3>
          <div className="space-y-2.5">
            {trainer.certifications.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 text-sm border-b border-brand-border pb-2">
                <div className="min-w-0">
                  <p className="font-medium text-brand-text truncate">{c.title}</p>
                  <p className="text-xs text-brand-muted">{c.issuingBody}</p>
                </div>
                {c.certificateFileUrl && (
                  <a
                    href={c.certificateFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-brand-primary inline-flex items-center gap-1 shrink-0 hover:underline"
                  >
                    View <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
            {trainer.documents.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2 text-sm border-b border-brand-border pb-2 last:border-b-0">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 text-brand-primary shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium text-brand-text truncate">{d.fileName}</p>
                    <p className="text-xs text-brand-muted">{d.documentType}</p>
                  </div>
                </div>
                <a
                  href={d.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-brand-primary inline-flex items-center gap-1 shrink-0 hover:underline"
                >
                  Open <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reason / Notes Modal */}
      <Modal
        open={Boolean(modalAction)}
        onClose={() => {
          setModalAction(null);
          setNotes('');
        }}
        title={modalAction?.title || 'Admin Review Notes'}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setModalAction(null);
                setNotes('');
              }}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={notes.trim().length < 5}
              loading={accountMutation.isPending || profileMutation.isPending || demoMutation.isPending}
              onClick={submitModal}
              className="w-full sm:w-auto"
            >
              Submit Decision
            </Button>
          </>
        }
      >
        <div className="space-y-3 pt-1">
          <Textarea
            label="Reason / Remarks for Trainer"
            required
            placeholder="Provide clear, actionable feedback (minimum 5 characters)..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
};
