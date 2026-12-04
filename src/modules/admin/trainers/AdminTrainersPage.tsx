import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  DataTable,
  DataTableColumn,
  PageHeader,
  SearchBar,
  StatusBadge,
  Tabs,
} from '../../../shared/components';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

interface AdminTrainerRow {
  id: string;
  fullName: string;
  email: string;
  primaryExpertise: string | null;
  city: string | null;
  accountStatus: string;
  profileApprovalStatus: string;
  isPublished: boolean;
  profileCompletionPct: number;
  skillsCount: number;
  approvedDemosCount: number;
  pendingDemosCount: number;
  onboardingProgress?: {
    completedStepsCount: number;
    totalStepsCount: number;
    nextPendingStep: string;
  };
}

export const AdminTrainersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);
  const navigate = useNavigate();

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  const query = useQuery({
    queryKey: ['admin', 'trainers', statusFilter, page, debouncedSearch],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminTrainerRow[]>>('/admin/trainers', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          accountStatus: statusFilter === 'ALL' ? undefined : statusFilter,
        },
      });
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const columns: DataTableColumn<AdminTrainerRow>[] = [
    {
      key: 'trainer',
      header: 'Trainer',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-brand-text">{r.fullName}</p>
          <p className="text-xs text-brand-muted break-all">{r.email}</p>
          {r.primaryExpertise && (
            <p className="text-xs text-brand-primary mt-0.5">{r.primaryExpertise}</p>
          )}
        </div>
      ),
    },
    {
      key: 'accountStatus',
      header: 'Account',
      render: (r) => <StatusBadge status={r.accountStatus} />,
    },
    {
      key: 'profile',
      header: 'Onboarding Progress',
      render: (r) => (
        <div className="space-y-1.5 min-w-[170px]">
          <div className="flex items-center justify-between gap-2">
            <StatusBadge status={r.profileApprovalStatus} />
            <span className="text-xs font-semibold text-brand-primary tabular-nums">
              {r.profileCompletionPct}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-brand-border overflow-hidden">
            <div
              className="h-full bg-brand-primary rounded-full"
              style={{ width: `${r.profileCompletionPct}%` }}
            />
          </div>
          <p className="text-[11px] text-brand-muted tabular-nums">
            {r.onboardingProgress
              ? `${r.onboardingProgress.completedStepsCount}/${r.onboardingProgress.totalStepsCount} steps · ${r.onboardingProgress.nextPendingStep}`
              : `${r.skillsCount} skills • ${r.approvedDemosCount} approved demos`}
          </p>
        </div>
      ),
    },
    {
      key: 'published',
      header: 'Public Status',
      render: (r) => (
        <StatusBadge status={r.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trainer Management & Verification"
        description="Review registrations, approve trainer accounts, verify profiles & skill demos, and control public publishing."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Trainer Management' }]}
      />

      <Tabs
        value={statusFilter}
        onChange={(next) => {
          setStatusFilter(next);
          setPage(1);
        }}
        items={[
          { value: 'ALL', label: 'All Trainers' },
          { value: 'PENDING_APPROVAL', label: 'Pending Approvals' },
          { value: 'MORE_INFO_REQUIRED', label: 'More Info Required' },
          { value: 'APPROVED', label: 'Approved' },
          { value: 'REJECTED', label: 'Rejected' },
          { value: 'SUSPENDED', label: 'Suspended' },
        ]}
      />

      <div className="max-w-md">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by trainer name, email, city, or expertise..."
        />
      </div>

      <DataTable
        columns={columns}
        rows={query.data?.items ?? []}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        error={query.error ? getApiErrorMessage(query.error) : null}
        onRetry={() => query.refetch()}
        emptyTitle="No trainers in this queue"
        emptyDescription="Trainers matching your current filter will appear here."
        pagination={
          query.data?.meta
            ? {
                page: query.data.meta.page,
                totalPages: query.data.meta.totalPages,
                totalItems: query.data.meta.total,
                onPageChange: setPage,
              }
            : undefined
        }
        rowActions={(row) => (
          <Button
            size="sm"
            variant="outline"
            icon={<Eye className="h-3.5 w-3.5" />}
            onClick={() => navigate(`/admin/trainers/${row.id}`)}
          >
            Review
          </Button>
        )}
      />
    </div>
  );
};
