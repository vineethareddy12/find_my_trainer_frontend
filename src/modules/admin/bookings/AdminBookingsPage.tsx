import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  Drawer,
  Input,
  PageHeader,
  SearchBar,
  StatusBadge,
  Textarea,
} from '../../../shared/components';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';
import { BookingTimeline } from '../../bookings/components/BookingTimeline';
import { AdminBookingQueueKey, bookingsApi, BookingSummaryDto } from '../../bookings/services/bookingsApi';
import { AdminBookingRelayPanel } from './AdminBookingRelayPanel';

const ADMIN_QUEUES: Array<{ key: AdminBookingQueueKey; label: string }> = [
  { key: 'ALL', label: 'All Bookings' },
  { key: 'NEW_REQUESTS', label: 'New Requests' },
  { key: 'UNDER_ADMIN_REVIEW', label: 'Under Admin Review' },
  { key: 'ASSIGNED_TO_TRAINERS', label: 'Assigned to Trainers' },
  { key: 'AWAITING_TRAINER_RESPONSE', label: 'Awaiting Response' },
  { key: 'TRAINER_ACCEPTED', label: 'Trainer Accepted' },
  { key: 'TRAINER_REJECTED', label: 'Trainer Rejected' },
  { key: 'ALTERNATIVE_TRAINER_ASSIGNMENT', label: 'Alternative Trainer' },
  { key: 'PENDING_ADMIN_CONFIRMATION', label: 'Pending Confirmation' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'RESCHEDULE_REQUESTS', label: 'Reschedule Requests' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'COMPLETED', label: 'Completed' },
];

export const AdminBookingsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const [queue, setQueue] = useState<AdminBookingQueueKey>('ALL');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [assignTrainerId, setAssignTrainerId] = useState('');
  const [requiresApproval, setRequiresApproval] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [confirmedDate, setConfirmedDate] = useState('');
  const [confirmedStart, setConfirmedStart] = useState('');
  const [confirmedEnd, setConfirmedEnd] = useState('');
  const [meetingLinkOrVenue, setMeetingLinkOrVenue] = useState('');
  const [adminFee, setAdminFee] = useState('');
  const [adminCurrency, setAdminCurrency] = useState('INR');
  const [payoutFee, setPayoutFee] = useState('');
  const [payoutCurrency, setPayoutCurrency] = useState('INR');
  const [cancelReason, setCancelReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const showToast = useToastStore((s) => s.showToast);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-bookings', { queue, search: debouncedSearch, page }],
    queryFn: () =>
      bookingsApi.adminListBookings({
        queue,
        search: debouncedSearch || undefined,
        page,
        limit: 12,
      }),
  });

  const { data: approvedTrainers = [] } = useQuery({
    queryKey: ['admin-approved-trainers-lookup'],
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<Array<{ id: string; fullName: string; email: string }>>
      >('/admin/trainers', { params: { accountStatus: 'APPROVED', limit: 50 } });
      return res.data.data;
    },
  });

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ['admin-booking-detail', selectedId],
    queryFn: () => bookingsApi.adminGetBookingDetail(selectedId!),
    enabled: Boolean(selectedId),
  });

  const onSuccessRefresh = (updated: Awaited<ReturnType<typeof bookingsApi.adminGetBookingDetail>>) => {
    queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    queryClient.setQueryData(['admin-booking-detail', updated.id], updated);
    setActionError(null);
  };

  const reviewMutation = useMutation({
    mutationFn: () => bookingsApi.adminReviewBooking(selectedId!, adminNotes || undefined),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const assignMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminAssignTrainer(selectedId!, {
        trainerId: assignTrainerId || undefined,
        notes: adminNotes || undefined,
      }),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const reassignMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminReassignAlternative(selectedId!, {
        trainerId: assignTrainerId,
        requiresApplicantApproval: requiresApproval,
        notes: adminNotes || 'Assigned alternative trainer due to unavailability',
      }),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const confirmMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminConfirmBooking(selectedId!, {
        confirmedDate: confirmedDate || undefined,
        confirmedStartTime: confirmedStart || undefined,
        confirmedEndTime: confirmedEnd || undefined,
        meetingLinkOrVenue: meetingLinkOrVenue || undefined,
        finalFee: adminFee !== '' ? Number(adminFee) : undefined,
        currency: adminCurrency,
        trainerPayoutFee: payoutFee !== '' ? Number(payoutFee) : undefined,
        trainerPayoutCurrency: payoutCurrency,
        adminNotes: adminNotes || undefined,
      }),
    onSuccess: (updated) => {
      onSuccessRefresh(updated);
      showToast('Booking confirmed and official schedule sent', 'success');
    },
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const pricingMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminUpdatePricing(selectedId!, {
        finalFee: Number(adminFee || 0),
        currency: adminCurrency,
        trainerPayoutFee: payoutFee !== '' ? Number(payoutFee) : undefined,
        trainerPayoutCurrency: payoutCurrency,
        notes: adminNotes || undefined,
      }),
    onSuccess: (updated) => {
      onSuccessRefresh(updated);
      showToast('Official Applicant & Trainer pricing saved', 'success');
    },
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const completeMutation = useMutation({
    mutationFn: () => bookingsApi.adminCompleteBooking(selectedId!, adminNotes || undefined),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      bookingsApi.adminCancelBooking(selectedId!, cancelReason || 'Cancelled by Admin coordinator'),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const rescheduleDecisionMutation = useMutation({
    mutationFn: (approved: boolean) =>
      bookingsApi.adminDecideReschedule(selectedId!, {
        approved,
        meetingLinkOrVenue: meetingLinkOrVenue || undefined,
        reason: adminNotes || undefined,
      }),
    onSuccess: onSuccessRefresh,
    onError: (e) => setActionError(getApiErrorMessage(e)),
  });

  const columns: DataTableColumn<BookingSummaryDto>[] = [
    {
      key: 'ref',
      header: 'Reference',
      render: (r) => (
        <div>
          <p className="text-xs font-bold text-brand-primary tabular-nums">{r.bookingNumber}</p>
          <p className="text-xs text-brand-muted">{r.offeringTitle || r.skillName}</p>
        </div>
      ),
    },
    {
      key: 'applicant',
      header: 'Applicant',
      render: (r) => (
        <div>
          <p className="text-sm font-medium text-brand-text">{r.applicantName}</p>
          <p className="text-xs text-brand-muted">{r.applicantEmail}</p>
        </div>
      ),
    },
    {
      key: 'trainer',
      header: 'Trainer',
      hideOnMobile: true,
      render: (r) => (
        <span className="text-xs font-medium text-brand-text">
          {r.assignedTrainerName || r.requestedTrainerName}
        </span>
      ),
    },
    {
      key: 'schedule',
      header: 'Date & Window',
      hideOnMobile: true,
      render: (r) => (
        <div className="text-xs text-brand-muted tabular-nums">
          <p className="text-brand-text font-medium">{r.confirmedDate || r.preferredDate}</p>
          <p>
            {r.confirmedStartTime || r.preferredStartTime}–{r.confirmedEndTime || r.preferredEndTime}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Centralized Booking Governance"
        description="Coordinate all booking queues: review requests, assign verified trainers, prevent conflicts, and issue final confirmations."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Bookings' }]}
      />

      {/* All 13 Booking Queues */}
      <div className="flex flex-wrap gap-2">
        {ADMIN_QUEUES.map((q) => (
          <button
            key={q.key}
            type="button"
            onClick={() => {
              setQueue(q.key);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              queue === q.key
                ? 'bg-brand-primary text-white border-brand-primary'
                : 'bg-white text-brand-text border-brand-border hover:bg-brand-light'
            }`}
          >
            {q.label}
          </button>
        ))}
      </div>

      <div className="max-w-lg">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search MT-YYYY-NNNNN, applicant, email, or skill..."
        />
      </div>

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        rowKey={(r) => r.id}
        loading={isLoading}
        error={isError ? getApiErrorMessage(error) : null}
        onRetry={() => refetch()}
        emptyTitle="No bookings in this queue"
        emptyDescription="Bookings routed through this stage will appear here."
        pagination={
          data
            ? {
                page: data.meta.page,
                totalPages: data.meta.totalPages,
                totalItems: data.meta.total,
                onPageChange: setPage,
              }
            : undefined
        }
        rowActions={(row) => (
          <Button
            size="sm"
            variant="outline"
            icon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => {
              setSelectedId(row.id);
              setAssignTrainerId(row.assignedTrainerId || row.requestedTrainerId);
              setConfirmedDate(row.confirmedDate || row.preferredDate);
              setConfirmedStart(row.confirmedStartTime || row.preferredStartTime);
              setConfirmedEnd(row.confirmedEndTime || row.preferredEndTime);
              setMeetingLinkOrVenue(row.meetingLinkOrVenue || '');
              setAdminFee(row.adminQuotedFee !== null ? String(row.adminQuotedFee) : '');
              setAdminCurrency(row.adminQuotedCurrency || 'INR');
              setPayoutFee(row.trainerPayoutFee !== null ? String(row.trainerPayoutFee) : '');
              setPayoutCurrency(row.trainerPayoutCurrency || row.adminQuotedCurrency || 'INR');
              setActionError(null);
            }}
          >
            Manage
          </Button>
        )}
      />

      {/* Admin Governance Drawer */}
      <Drawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail ? `Booking ${detail.bookingNumber}` : 'Booking Governance'}
        subtitle={detail ? `${detail.applicantName} • ${detail.skillName}` : undefined}
      >
        {loadingDetail || !detail ? (
          <p className="text-sm text-brand-muted">Loading booking governance details...</p>
        ) : (
          <div className="space-y-5">
            {actionError && (
              <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {actionError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.status} />
              <Badge variant="neutral">{detail.trainingMode}</Badge>
              <Badge variant="neutral">{detail.learnersCount} seat{detail.learnersCount > 1 ? 's' : ''}</Badge>
            </div>

            <div className="rounded-[8px] border border-brand-border bg-brand-light/30 p-4 space-y-1.5 text-xs">
              <p>
                <span className="text-brand-muted">Applicant:</span>{' '}
                <strong>{detail.applicantName}</strong> ({detail.applicantEmail})
              </p>
              <p>
                <span className="text-brand-muted">Requested Trainer:</span>{' '}
                <strong>{detail.requestedTrainerName}</strong>
              </p>
              {detail.assignedTrainerName && (
                <p>
                  <span className="text-brand-muted">Assigned Trainer:</span>{' '}
                  <strong>{detail.assignedTrainerName}</strong>
                </p>
              )}
              <p>
                <span className="text-brand-muted">Preferred Slot:</span> {detail.preferredDate} •{' '}
                {detail.preferredStartTime}–{detail.preferredEndTime} ({detail.timeZone})
              </p>
              {detail.learningGoals && (
                <p className="pt-1 text-brand-text">Goals: {detail.learningGoals}</p>
              )}
            </div>

            {detail.responses.length > 0 && (
              <div className="rounded-[8px] border border-brand-border p-4 space-y-2 text-xs">
                <h4 className="font-semibold text-brand-text">Latest Trainer Response</h4>
                {detail.responses.slice(0, 2).map((resp) => (
                  <div key={resp.id} className="border-t border-brand-border pt-2 first:border-t-0 first:pt-0">
                    <p>
                      <strong>{resp.trainerName}</strong> — {resp.decision.replace(/_/g, ' ')}
                    </p>
                    {resp.reason && <p className="text-brand-muted">Reason: {resp.reason}</p>}
                    {resp.remarksForAdmin && <p className="text-brand-muted">Remarks: {resp.remarksForAdmin}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Admin Actions */}
            {detail.status !== 'CANCELLED' && detail.status !== 'COMPLETED' && (
              <div className="rounded-[8px] border border-brand-border p-4 space-y-3">
                <h4 className="text-sm font-semibold text-brand-text">Admin Operations</h4>

                {detail.status === 'REQUESTED' && (
                  <Button
                    size="sm"
                    fullWidth
                    loading={reviewMutation.isPending}
                    onClick={() => reviewMutation.mutate()}
                  >
                    Move to Under Admin Review
                  </Button>
                )}

                {detail.status === 'RESCHEDULE_REQUESTED' && (
                  <div className="rounded bg-amber-50 border border-amber-200 p-3 space-y-2 text-xs">
                    <p className="font-semibold text-amber-900">
                      Applicant Reschedule: {detail.rescheduleRequestedDate} •{' '}
                      {detail.rescheduleRequestedStart}–{detail.rescheduleRequestedEnd}
                    </p>
                    <p className="text-amber-800">{detail.rescheduleReason}</p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        loading={rescheduleDecisionMutation.isPending}
                        onClick={() => rescheduleDecisionMutation.mutate(true)}
                      >
                        Approve Reschedule
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        loading={rescheduleDecisionMutation.isPending}
                        onClick={() => rescheduleDecisionMutation.mutate(false)}
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                )}

                {detail.status !== 'CONFIRMED' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-brand-text mb-1">
                        Assign / Alternative Trainer
                      </label>
                      <select
                        value={assignTrainerId}
                        onChange={(e) => setAssignTrainerId(e.target.value)}
                        className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                      >
                        <option value={detail.requestedTrainerId}>
                          {detail.requestedTrainerName} (Requested)
                        </option>
                        {approvedTrainers
                          .filter((t) => t.id !== detail.requestedTrainerId)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.fullName} ({t.email})
                            </option>
                          ))}
                      </select>
                    </div>

                    <Textarea
                      label="Admin Coordination Notes"
                      rows={2}
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      placeholder="Assignment notes, trainer context, or confirmation remarks..."
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        loading={assignMutation.isPending}
                        onClick={() => assignMutation.mutate()}
                      >
                        Assign to Trainer
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        loading={reassignMutation.isPending}
                        disabled={!assignTrainerId}
                        onClick={() => reassignMutation.mutate()}
                      >
                        Reassign Alternative
                      </Button>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-brand-muted cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requiresApproval}
                        onChange={(e) => setRequiresApproval(e.target.checked)}
                        className="accent-[#550000]"
                      />
                      Require applicant approval for alternative trainer
                    </label>

                    {/* Official Session Pricing (Decided by Admin) */}
                    <div className="pt-3 border-t border-brand-border space-y-2.5">
                      <p className="text-xs font-semibold text-brand-text">
                        3-Tier Session Pricing (Admin Managed)
                      </p>
                      <div className="grid grid-cols-3 gap-2 rounded bg-brand-light/60 border border-brand-border p-2.5 text-[11px] tabular-nums">
                        <div>
                          <p className="text-brand-muted">Trainer Quoted</p>
                          <p className="font-semibold text-brand-text">
                            {detail.offeringPrice !== null
                              ? `${detail.offeringCurrency} ${detail.offeringPrice}`
                              : 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p className="text-brand-muted">Applicant Price</p>
                          <p className="font-semibold text-brand-primary">
                            {detail.adminQuotedFee !== null
                              ? `${detail.adminQuotedCurrency || 'INR'} ${detail.adminQuotedFee}`
                              : 'Not set'}
                          </p>
                        </div>
                        <div>
                          <p className="text-brand-muted">Given to Trainer</p>
                          <p className="font-semibold text-[#15803D]">
                            {detail.trainerPayoutFee !== null
                              ? `${detail.trainerPayoutCurrency || 'INR'} ${detail.trainerPayoutFee}`
                              : 'Not set'}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-1">
                          <label className="block text-xs font-medium text-brand-text mb-1">Currency</label>
                          <select
                            value={adminCurrency}
                            onChange={(e) => {
                              setAdminCurrency(e.target.value);
                              setPayoutCurrency(e.target.value);
                            }}
                            className="w-full h-10 px-2.5 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                          >
                            <option value="INR">INR</option>
                            <option value="USD">USD</option>
                            <option value="EUR">EUR</option>
                            <option value="GBP">GBP</option>
                          </select>
                        </div>
                        <div className="col-span-2">
                          <Input
                            label="Applicant Session Fee *"
                            type="number"
                            min={0}
                            value={adminFee}
                            onChange={(e) => setAdminFee(e.target.value)}
                            placeholder="Set fee for applicant"
                          />
                        </div>
                      </div>
                      <Input
                        label="Trainer Payout (Given to Trainer)"
                        type="number"
                        min={0}
                        value={payoutFee}
                        onChange={(e) => setPayoutFee(e.target.value)}
                        placeholder={
                          detail.offeringPrice !== null
                            ? `Ref quoted: ${detail.offeringPrice}`
                            : 'Amount Admin pays trainer'
                        }
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        fullWidth
                        loading={pricingMutation.isPending}
                        disabled={adminFee === ''}
                        onClick={() => pricingMutation.mutate()}
                      >
                        Save Official Applicant &amp; Trainer Pricing
                      </Button>
                    </div>

                    {/* Finalize & Confirm Section */}
                    <div className="pt-3 border-t border-brand-border space-y-2.5">
                      <p className="text-xs font-semibold text-brand-text">
                        Finalize &amp; Confirm Schedule
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          label="Date"
                          type="date"
                          value={confirmedDate}
                          onChange={(e) => setConfirmedDate(e.target.value)}
                        />
                        <Input
                          label="Start"
                          type="time"
                          value={confirmedStart}
                          onChange={(e) => setConfirmedStart(e.target.value)}
                        />
                        <Input
                          label="End"
                          type="time"
                          value={confirmedEnd}
                          onChange={(e) => setConfirmedEnd(e.target.value)}
                        />
                      </div>
                      <Input
                        label="Meeting Link or Classroom Venue"
                        value={meetingLinkOrVenue}
                        onChange={(e) => setMeetingLinkOrVenue(e.target.value)}
                        placeholder="https://zoom.us/j/... or Hyderabad Hitech City Center"
                      />
                      <Button
                        fullWidth
                        loading={confirmMutation.isPending}
                        onClick={() => confirmMutation.mutate()}
                      >
                        Finalize &amp; Confirm Booking
                      </Button>
                    </div>
                  </>
                )}

                {detail.status === 'CONFIRMED' && (
                  <div className="space-y-3 pt-2 border-t border-brand-border">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-brand-text mb-1">Currency</label>
                        <select
                          value={adminCurrency}
                          onChange={(e) => setAdminCurrency(e.target.value)}
                          className="w-full h-10 px-2.5 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
                        >
                          <option value="INR">INR</option>
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                        </select>
                      </div>
                      <div className="col-span-2">
                        <Input
                          label="Admin Session Fee"
                          type="number"
                          min={0}
                          value={adminFee}
                          onChange={(e) => setAdminFee(e.target.value)}
                          placeholder={
                            detail.confirmation
                              ? String(detail.confirmation.finalFee)
                              : 'Update fee'
                          }
                        />
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      fullWidth
                      loading={pricingMutation.isPending}
                      disabled={adminFee === ''}
                      onClick={() => pricingMutation.mutate()}
                    >
                      Update Official Session Fee
                    </Button>
                    <Button
                      fullWidth
                      loading={completeMutation.isPending}
                      onClick={() => completeMutation.mutate()}
                    >
                      Mark Session Completed
                    </Button>
                  </div>
                )}

                <div className="pt-3 border-t border-brand-border space-y-2">
                  <Input
                    label="Admin Cancellation Reason"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation (releases locked seats)..."
                  />
                  <Button
                    size="sm"
                    variant="danger"
                    fullWidth
                    loading={cancelMutation.isPending}
                    disabled={cancelReason.trim().length < 3}
                    onClick={() => cancelMutation.mutate()}
                  >
                    Cancel Booking
                  </Button>
                </div>
              </div>
            )}

            <AdminBookingRelayPanel
              bookingId={detail.id}
              hasAssignedTrainer={Boolean(detail.assignedTrainerId)}
            />

            <div className="space-y-3 pt-2 border-t border-brand-border">
              <h4 className="text-sm font-semibold text-brand-text">Booking Status History</h4>
              <BookingTimeline history={detail.statusHistory} />
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
