import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  PageHeader,
  SearchBar,
  StatusBadge,
  Switch,
  Tabs,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';
import { formatDateTime } from '../../../shared/utils/formatters';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  status: string;
  roles: string[];
  createdAt: string;
}

interface RoleRecord {
  id: string;
  code: string;
  name: string;
  description: string | null;
  permissions: Array<{ id: string; code: string; module: string }>;
}

interface PlatformSetting {
  id: string;
  key: string;
  value: { enabled?: boolean } & Record<string, unknown>;
  description: string | null;
  updatedAt: string;
}

interface AuditLogRow {
  id: string;
  action: string;
  targetEntity: string;
  targetId: string | null;
  createdAt: string;
  adminUser: { fullName: string; email: string };
}

export const AdminSettingsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('users');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', page, debouncedSearch],
    enabled: activeTab === 'users',
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminUserRow[]>>('/admin/users', {
        params: { page, limit: 10, search: debouncedSearch || undefined },
      });
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const rolesQuery = useQuery({
    queryKey: ['admin', 'roles'],
    enabled: activeTab === 'roles',
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<RoleRecord[]>>('/admin/roles');
      return res.data.data;
    },
  });

  const settingsQuery = useQuery({
    queryKey: ['admin', 'settings'],
    enabled: activeTab === 'platform',
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<PlatformSetting[]>>('/admin/settings');
      return res.data.data;
    },
  });

  const auditQuery = useQuery({
    queryKey: ['admin', 'audit-logs', page],
    enabled: activeTab === 'audit',
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AuditLogRow[]>>('/admin/audit-logs', {
        params: { page, limit: 12 },
      });
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const toggleUserMutation = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: string }) =>
      apiClient.patch(`/admin/users/${userId}/status`, { status }),
    onSuccess: async () => {
      showToast('User status updated', 'success');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-overview'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const toggleSettingMutation = useMutation({
    mutationFn: ({ key, enabled, description }: { key: string; enabled: boolean; description?: string | null }) =>
      apiClient.put(`/admin/settings/${encodeURIComponent(key)}`, {
        value: { enabled },
        description: description || undefined,
      }),
    onSuccess: async () => {
      showToast('Platform setting saved', 'success');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard-overview'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const userColumns: DataTableColumn<AdminUserRow>[] = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-brand-text">{row.fullName}</p>
          <p className="text-xs text-brand-muted break-all">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'roles',
      header: 'Roles',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.roles.map((r) => (
            <Badge key={r}>{r}</Badge>
          ))}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (row) => <span className="tabular-nums text-xs">{formatDateTime(row.createdAt)}</span>,
    },
  ];

  const auditColumns: DataTableColumn<AuditLogRow>[] = [
    { key: 'action', header: 'Action', render: (r) => <Badge>{r.action}</Badge> },
    { key: 'target', header: 'Target', render: (r) => <span className="text-xs">{r.targetEntity}</span> },
    { key: 'admin', header: 'Actor', render: (r) => <span className="text-xs">{r.adminUser.fullName}</span> },
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (r) => <span className="tabular-nums text-xs">{formatDateTime(r.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings, RBAC & Audit Logs"
        description="Manage platform users, PostgreSQL roles & permissions, global rules, and audit trails."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Settings & RBAC' }]}
        actions={
          <Link to="/admin/dashboard">
            <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />}>
              Back to Dashboard
            </Button>
          </Link>
        }
      />

      <Tabs
        value={activeTab}
        onChange={(next) => {
          setActiveTab(next);
          setPage(1);
        }}
        items={[
          { value: 'users', label: 'User Management' },
          { value: 'roles', label: 'Roles & Permissions' },
          { value: 'platform', label: 'Platform Settings' },
          { value: 'audit', label: 'Audit Logs' },
        ]}
      />

      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="max-w-md">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Filter users by name or email..."
            />
          </div>
          <DataTable
            columns={userColumns}
            rows={usersQuery.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={usersQuery.isLoading}
            error={usersQuery.error ? getApiErrorMessage(usersQuery.error) : null}
            onRetry={() => usersQuery.refetch()}
            pagination={
              usersQuery.data?.meta
                ? {
                    page: usersQuery.data.meta.page,
                    totalPages: usersQuery.data.meta.totalPages,
                    totalItems: usersQuery.data.meta.total,
                    onPageChange: setPage,
                  }
                : undefined
            }
            rowActions={(row) => (
              <Button
                size="sm"
                variant={row.status === 'ACTIVE' ? 'outline' : 'primary'}
                loading={toggleUserMutation.isPending}
                onClick={() =>
                  toggleUserMutation.mutate({
                    userId: row.id,
                    status: row.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                  })
                }
              >
                {row.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
              </Button>
            )}
          />
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(rolesQuery.data ?? []).map((role) => (
            <div key={role.id} className="rounded-card border border-brand-border bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-brand-text">{role.name}</h3>
                <Badge>{role.code}</Badge>
              </div>
              {role.description && <p className="text-xs text-brand-muted">{role.description}</p>}
              <div className="pt-2 border-t border-brand-border">
                <p className="text-xs font-semibold text-brand-text mb-2">
                  Assigned Permissions ({role.permissions.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {role.permissions.map((perm) => (
                    <Badge key={perm.id} variant="neutral">
                      {perm.code}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'platform' && (
        <div className="rounded-card border border-brand-border bg-white p-5 divide-y divide-brand-border">
          {(settingsQuery.data ?? []).map((setting) => (
            <div key={setting.id} className="py-3 first:pt-0 last:pb-0">
              <Switch
                label={setting.key}
                description={setting.description ?? undefined}
                checked={Boolean(setting.value?.enabled)}
                disabled={toggleSettingMutation.isPending}
                onChange={(checked) =>
                  toggleSettingMutation.mutate({
                    key: setting.key,
                    enabled: checked,
                    description: setting.description,
                  })
                }
              />
            </div>
          ))}
        </div>
      )}

      {activeTab === 'audit' && (
        <DataTable
          columns={auditColumns}
          rows={auditQuery.data?.items ?? []}
          rowKey={(r) => r.id}
          loading={auditQuery.isLoading}
          error={auditQuery.error ? getApiErrorMessage(auditQuery.error) : null}
          onRetry={() => auditQuery.refetch()}
          pagination={
            auditQuery.data?.meta
              ? {
                  page: auditQuery.data.meta.page,
                  totalPages: auditQuery.data.meta.totalPages,
                  totalItems: auditQuery.data.meta.total,
                  onPageChange: setPage,
                }
              : undefined
          }
        />
      )}
    </div>
  );
};
