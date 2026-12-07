import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Mail, Phone } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  Drawer,
  PageHeader,
  SearchBar,
  Select,
  StatCard,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';
import { formatDateTime } from '../../../shared/utils/formatters';

interface PublicInquiryRow {
  id: string;
  source: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  trainerProfileId: string | null;
  trainerName: string | null;
  skillName: string | null;
  offeringTitle: string | null;
  preferredMode: string | null;
  preferredDate: string | null;
  adminNotes: string | null;
  status: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'ARCHIVED';
  createdAt: string;
}

const STATUS_VARIANTS: Record<PublicInquiryRow['status'], 'info' | 'warning' | 'success' | 'neutral'> = {
  NEW: 'info',
  CONTACTED: 'warning',
  CONVERTED: 'success',
  ARCHIVED: 'neutral',
};

export const AdminInquiriesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const [sourceTab, setSourceTab] = useState<'ALL' | 'TRAINER_BOOKING' | 'CONTACT_PAGE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PublicInquiryRow['status']>('ALL');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<PublicInquiryRow | null>(null);
  const [nextStatus, setNextStatus] = useState<PublicInquiryRow['status']>('CONTACTED');
  const [adminNotes, setAdminNotes] = useState('');

  const inquiriesQuery = useQuery({
    queryKey: ['admin', 'inquiries', sourceTab, statusFilter, debouncedSearch, page],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{
          items: PublicInquiryRow[];
          summary: { newCount: number; trainerBookingCount: number; contactCount: number };
        }>
      >('/admin/inquiries', {
        params: {
          page,
          limit: 12,
          source: sourceTab,
          status: statusFilter,
          search: debouncedSearch || undefined,
        },
      });
      return {
        items: res.data.data.items,
        summary: res.data.data.summary,
        meta: res.data.meta as PaginationMeta,
      };
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, notes }: { id: string; status: PublicInquiryRow['status']; notes: string }) =>
      apiClient.patch(`/admin/inquiries/${id}`, {
        status,
        adminNotes: notes.trim() || null,
      }),
    onSuccess: async () => {
      showToast('Inquiry status updated', 'success');
      setSelected(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'inquiries'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const columns: DataTableColumn<PublicInquiryRow>[] = [
    {
      key: 'visitor',
      header: 'Visitor Contact',
      render: (row) => (
        <div className="min-w-0 space-y-0.5">
          <p className="font-semibold text-brand-text">{row.name}</p>
          <p className="text-xs text-brand-muted break-all">{row.email}</p>
          {row.phone && <p className="text-xs font-medium text-brand-primary">{row.phone}</p>}
        </div>
      ),
    },
    {
      key: 'source',
      header: 'Source',
      render: (row) => (
        <Badge variant={row.source === 'TRAINER_BOOKING' ? 'brand' : 'neutral'}>
          {row.source === 'TRAINER_BOOKING' ? 'Trainer Booking' : 'Contact Form'}
        </Badge>
      ),
    },
    {
      key: 'details',
      header: 'Requested Trainer / Subject',
      render: (row) => (
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium text-brand-text">
            {row.trainerName || row.subject}
          </p>
          {(row.skillName || row.offeringTitle || row.preferredMode) && (
            <p className="text-xs text-brand-muted">
              {[row.skillName, row.offeringTitle, row.preferredMode].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={STATUS_VARIANTS[row.status]}>{row.status}</Badge>,
    },
    {
      key: 'createdAt',
      header: 'Received',
      render: (row) => <span className="text-xs tabular-nums">{formatDateTime(row.createdAt)}</span>,
    },
  ];

  const summary = inquiriesQuery.data?.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Public Website Inquiries"
        description="Manage booking inquiries submitted by public website visitors and general contact messages."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Public Inquiries' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="New / Unread"
          value={summary?.newCount ?? 0}
          onClick={() => {
            setStatusFilter('NEW');
            setPage(1);
          }}
        />
        <StatCard
          title="Trainer Booking Leads"
          value={summary?.trainerBookingCount ?? 0}
          onClick={() => {
            setSourceTab('TRAINER_BOOKING');
            setStatusFilter('ALL');
            setPage(1);
          }}
        />
        <StatCard
          title="General Contact Inquiries"
          value={summary?.contactCount ?? 0}
          onClick={() => {
            setSourceTab('CONTACT_PAGE');
            setStatusFilter('ALL');
            setPage(1);
          }}
        />
      </div>

      <Tabs
        value={sourceTab}
        onChange={(next) => {
          setSourceTab(next as typeof sourceTab);
          setPage(1);
        }}
        items={[
          { label: 'All Inquiries', value: 'ALL' },
          { label: 'Trainer Booking Leads', value: 'TRAINER_BOOKING' },
          { label: 'Contact Form', value: 'CONTACT_PAGE' },
        ]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by visitor name, email, phone, trainer, or skill..."
          />
        </div>
        <Select
          aria-label="Filter inquiry status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setPage(1);
          }}
          options={[
            { label: 'All Statuses', value: 'ALL' },
            { label: 'New', value: 'NEW' },
            { label: 'Contacted', value: 'CONTACTED' },
            { label: 'Converted to Booking', value: 'CONVERTED' },
            { label: 'Archived', value: 'ARCHIVED' },
          ]}
        />
      </div>

      <DataTable
        columns={columns}
        rows={inquiriesQuery.data?.items ?? []}
        rowKey={(r) => r.id}
        loading={inquiriesQuery.isLoading}
        error={inquiriesQuery.error ? getApiErrorMessage(inquiriesQuery.error) : null}
        onRetry={() => inquiriesQuery.refetch()}
        emptyTitle="No public inquiries found"
        emptyDescription="Visitor booking leads and contact submissions will appear here."
        pagination={
          inquiriesQuery.data?.meta
            ? {
                page: inquiriesQuery.data.meta.page,
                totalPages: inquiriesQuery.data.meta.totalPages,
                totalItems: inquiriesQuery.data.meta.total,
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
              setSelected(row);
              setNextStatus(row.status);
              setAdminNotes(row.adminNotes ?? '');
            }}
          >
            Manage
          </Button>
        )}
      />

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Inquiry from ${selected.name}` : 'Inquiry Details'}
        subtitle={selected ? `${selected.email}${selected.phone ? ` • ${selected.phone}` : ''}` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button
              loading={updateMutation.isPending}
              onClick={() =>
                selected &&
                updateMutation.mutate({
                  id: selected.id,
                  status: nextStatus,
                  notes: adminNotes,
                })
              }
            >
              Save Follow-Up
            </Button>
          </div>
        }
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge variant={selected.source === 'TRAINER_BOOKING' ? 'brand' : 'neutral'}>
                {selected.source === 'TRAINER_BOOKING' ? 'Trainer Booking Lead' : 'Contact Form'}
              </Badge>
              <Badge variant={STATUS_VARIANTS[selected.status]}>{selected.status}</Badge>
            </div>

            <div className="rounded-control border border-brand-border bg-brand-light/40 p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap gap-3">
                <a
                  href={`mailto:${selected.email}`}
                  className="inline-flex items-center gap-1.5 text-brand-primary font-medium hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" /> {selected.email}
                </a>
                {selected.phone && (
                  <a
                    href={`tel:${selected.phone}`}
                    className="inline-flex items-center gap-1.5 text-brand-primary font-medium hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5" /> {selected.phone}
                  </a>
                )}
              </div>
              {selected.trainerName && (
                <p>
                  <strong>Requested Trainer:</strong> {selected.trainerName}
                </p>
              )}
              {selected.offeringTitle && (
                <p>
                  <strong>Offering:</strong> {selected.offeringTitle}
                </p>
              )}
              {selected.skillName && (
                <p>
                  <strong>Skill / Topic:</strong> {selected.skillName}
                </p>
              )}
              {(selected.preferredMode || selected.preferredDate) && (
                <p>
                  <strong>Preferences:</strong>{' '}
                  {[selected.preferredMode, selected.preferredDate].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-brand-muted uppercase mb-1">
                Message / Requirements
              </p>
              <p className="text-sm text-brand-text whitespace-pre-wrap rounded-control border border-brand-border p-3 bg-white">
                {selected.message}
              </p>
            </div>

            <Select
              label="Follow-Up Status"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as PublicInquiryRow['status'])}
              options={[
                { label: 'New', value: 'NEW' },
                { label: 'Contacted', value: 'CONTACTED' },
                { label: 'Converted to Booking', value: 'CONVERTED' },
                { label: 'Archived', value: 'ARCHIVED' },
              ]}
            />

            <Textarea
              label="Admin Follow-Up Notes"
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Record call outcomes, trainer availability check, or next steps..."
            />
          </div>
        )}
      </Drawer>
    </div>
  );
};
