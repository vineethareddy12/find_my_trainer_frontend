import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, KeyRound, Plus, RotateCcw, ShieldCheck } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ActiveSessionsCard,
  Badge,
  Button,
  Checkbox,
  DataTable,
  DataTableColumn,
  Drawer,
  Input,
  PageHeader,
  SearchBar,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { PlatformPoliciesSection, PlatformSetting } from './PlatformPoliciesSection';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { useAuthStore } from '../../../shared/stores/authStore';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';
import { formatDateTime } from '../../../shared/utils/formatters';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  status: string;
  roles: string[];
  rolePermissions?: string[];
  customPermissions?: string[];
  deniedPermissions?: string[];
  effectivePermissions?: string[];
  createdAt: string;
}

interface PermissionRecord {
  id: string;
  code: string;
  module: string;
  description?: string | null;
}

function formatPermissionTitle(code: string): string {
  const parts = code.split('.');
  const relevant = parts.length > 1 ? parts.slice(1) : parts;
  return relevant
    .map((segment) =>
      segment
        .split(/[_-]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
    )
    .join(' — ');
}

interface RoleRecord {
  id: string;
  code: string;
  name: string;
  description: string | null;
  permissions: PermissionRecord[];
}

interface AuditLogRow {
  id: string;
  action: string;
  targetEntity: string;
  targetId: string | null;
  createdAt: string;
  adminUser: { fullName: string; email: string };
}

const VALID_ADMIN_TABS = new Set(['users', 'roles', 'platform', 'audit', 'profile']);

export const AdminSettingsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = tabParam && VALID_ADMIN_TABS.has(tabParam) ? tabParam : 'users';
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user: authUser, accessToken, setSession, clearSession } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  // Admin Profile & Security tab state
  const [adminFullName, setAdminFullName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminDesignation, setAdminDesignation] = useState('');
  const [adminDepartment, setAdminDepartment] = useState('');
  const [adminBio, setAdminBio] = useState('');
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');

  // Role permission drawer state
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [selectedRolePerms, setSelectedRolePerms] = useState<string[]>([]);

  // Per-user custom permission drawer state
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [selectedUserPerms, setSelectedUserPerms] = useState<string[]>([]);

  // Create custom permission drawer state
  const [createPermOpen, setCreatePermOpen] = useState(false);
  const [newPermCode, setNewPermCode] = useState('');
  const [newPermModule, setNewPermModule] = useState<'trainer' | 'applicant' | 'admin'>('trainer');
  const [newPermDesc, setNewPermDesc] = useState('');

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

  const permissionsQuery = useQuery({
    queryKey: ['admin', 'permissions'],
    enabled: activeTab === 'roles' || activeTab === 'users',
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<PermissionRecord[]>>('/admin/permissions');
      return res.data.data;
    },
  });

  const groupedPermissions = useMemo(() => {
    const groups: Record<string, PermissionRecord[]> = {};
    for (const perm of permissionsQuery.data ?? []) {
      const mod = perm.module || 'general';
      if (!groups[mod]) groups[mod] = [];
      groups[mod].push(perm);
    }
    return Object.entries(groups);
  }, [permissionsQuery.data]);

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

  const myAdminQuery = useQuery({
    queryKey: ['users', 'me'],
    enabled: activeTab === 'profile',
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{
          email: string;
          fullName: string;
          phone: string | null;
          adminProfile?: { designation: string; department: string; bio: string | null } | null;
        }>
      >('/users/me');
      return res.data.data;
    },
  });

  useEffect(() => {
    if (!myAdminQuery.data) return;
    setAdminFullName(myAdminQuery.data.fullName ?? '');
    setAdminPhone(myAdminQuery.data.phone ?? '');
    setAdminDesignation(myAdminQuery.data.adminProfile?.designation ?? 'Operations Administrator');
    setAdminDepartment(myAdminQuery.data.adminProfile?.department ?? 'Platform Operations');
    setAdminBio(myAdminQuery.data.adminProfile?.bio ?? '');
  }, [myAdminQuery.data]);

  const saveAdminProfileMutation = useMutation({
    mutationFn: () =>
      apiClient.patch('/users/me', {
        fullName: adminFullName.trim(),
        phone: adminPhone.trim() || null,
        designation: adminDesignation.trim(),
        department: adminDepartment.trim(),
        bio: adminBio.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users', 'me'] });
      if (authUser && accessToken) {
        setSession({ ...authUser, fullName: adminFullName.trim(), phone: adminPhone.trim() || null }, accessToken);
      }
      showToast('Admin profile updated', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const changeAdminPwdMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/users/me/change-password', {
        currentPassword: curPwd,
        newPassword: newPwd,
      }),
    onSuccess: () => {
      setCurPwd('');
      setNewPwd('');
      setConfirmPwd('');
      clearSession();
      showToast('Password updated. Please sign in again.', 'success');
      navigate('/login', { replace: true });
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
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

  const saveUserPermsMutation = useMutation({
    mutationFn: ({ userId, permissions }: { userId: string; permissions: string[] }) =>
      apiClient.put(`/admin/users/${userId}/permissions`, { permissions }),
    onSuccess: async () => {
      showToast('User permissions updated', 'success');
      setEditingUser(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const saveRolePermsMutation = useMutation({
    mutationFn: ({ roleId, permissionIds }: { roleId: string; permissionIds: string[] }) =>
      apiClient.put(`/admin/roles/${roleId}/permissions`, { permissionIds }),
    onSuccess: async () => {
      showToast('Role permissions updated', 'success');
      setEditingRole(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'roles'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'users'] }),
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const createPermMutation = useMutation({
    mutationFn: (payload: { code: string; module: string; description?: string }) =>
      apiClient.post('/admin/permissions', payload),
    onSuccess: async () => {
      showToast('Permission added to master catalog', 'success');
      setCreatePermOpen(false);
      setNewPermCode('');
      setNewPermDesc('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'permissions'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const saveSettingMutation = useMutation({
    mutationFn: ({
      key,
      value,
      description,
    }: {
      key: string;
      value: Record<string, unknown>;
      description?: string | null;
    }) =>
      apiClient.put(`/admin/settings/${encodeURIComponent(key)}`, {
        value,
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

  const togglePermCode = (list: string[], code: string, checked: boolean): string[] =>
    checked ? Array.from(new Set([...list, code])) : list.filter((c) => c !== code);

  const roleFilteredPermissions = useMemo(() => {
    if (!editingRole) return [];
    const targetModule = editingRole.code.toLowerCase();
    const matched = groupedPermissions.filter(
      ([moduleName]) => moduleName.toLowerCase() === targetModule,
    );
    return matched.length > 0 ? matched : groupedPermissions;
  }, [editingRole, groupedPermissions]);

  const userFilteredPermissions = useMemo(() => {
    if (!editingUser) return [];
    const targetModule = (editingUser.roles[0] ?? '').toLowerCase();
    const matched = groupedPermissions.filter(
      ([moduleName]) => moduleName.toLowerCase() === targetModule,
    );
    return matched.length > 0 ? matched : groupedPermissions;
  }, [editingUser, groupedPermissions]);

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
      header: 'Role & Access',
      render: (row) => {
        const extraCount = row.customPermissions?.length ?? 0;
        const restrictedCount = row.deniedPermissions?.length ?? 0;
        const activeCount = row.effectivePermissions?.length;
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {row.roles.map((r) => (
              <Badge key={r}>{r}</Badge>
            ))}
            {extraCount > 0 && <Badge variant="success">+{extraCount} extra</Badge>}
            {restrictedCount > 0 && <Badge variant="warning">-{restrictedCount} restricted</Badge>}
            {typeof activeCount === 'number' && (
              <span className="text-[11px] text-brand-muted">{activeCount} active</span>
            )}
          </div>
        );
      },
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
        description="Manage platform users, assign permissions per role or per user, manually edit platform settings, and review audit trails."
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
          setPage(1);
          setSearchParams(next === 'users' ? {} : { tab: next });
        }}
        items={[
          { value: 'users', label: 'Users & Access' },
          { value: 'roles', label: 'Roles & Permissions' },
          { value: 'platform', label: 'Platform Policies & Config' },
          { value: 'audit', label: 'Audit Trail' },
          { value: 'profile', label: 'My Admin Profile & Security' },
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
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<KeyRound className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setEditingUser(row);
                    setSelectedUserPerms(
                      row.effectivePermissions ?? row.rolePermissions ?? row.customPermissions ?? [],
                    );
                  }}
                >
                  Permissions
                </Button>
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
              </div>
            )}
          />
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-brand-muted">
              Edit default permissions assigned to each role, or add new permissions into the PostgreSQL catalog.
            </p>
            <Button
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setCreatePermOpen(true)}
            >
              Add Permission
            </Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(rolesQuery.data ?? []).map((role) => (
              <div key={role.id} className="rounded-card border border-brand-border bg-white p-5 space-y-3 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-brand-text">{role.name}</h3>
                  <Badge>{role.code}</Badge>
                </div>
                {role.description && <p className="text-xs text-brand-muted">{role.description}</p>}
                <div className="pt-2 border-t border-brand-border flex-1">
                  <p className="text-xs font-semibold text-brand-text mb-2">
                    Assigned Permissions ({role.permissions.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {role.permissions.map((perm) => (
                      <Badge key={perm.id} variant="neutral">
                        {formatPermissionTitle(perm.code)}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="pt-3 border-t border-brand-border">
                  <Button
                    size="sm"
                    variant="outline"
                    fullWidth
                    icon={<ShieldCheck className="h-4 w-4" />}
                    onClick={() => {
                      setEditingRole(role);
                      setSelectedRolePerms(role.permissions.map((p) => p.code));
                    }}
                  >
                    Edit Role Permissions
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'platform' && (
        <PlatformPoliciesSection
          settings={settingsQuery.data ?? []}
          isSaving={saveSettingMutation.isPending}
          onSaveSetting={(payload) => saveSettingMutation.mutateAsync(payload)}
        />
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

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveAdminProfileMutation.mutate();
            }}
            className="rounded-card border border-brand-border bg-white p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-brand-text">My Admin Profile</h2>
                <p className="text-xs text-brand-muted mt-0.5">
                  Update your administrator name, contact details, designation, and department.
                </p>
              </div>
              <Input label="Email" value={myAdminQuery.data?.email || ''} disabled />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  required
                  value={adminFullName}
                  onChange={(e) => setAdminFullName(e.target.value)}
                />
                <Input
                  label="Phone Number"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Designation"
                  value={adminDesignation}
                  onChange={(e) => setAdminDesignation(e.target.value)}
                  placeholder="e.g., Operations Administrator"
                />
                <Input
                  label="Department"
                  value={adminDepartment}
                  onChange={(e) => setAdminDepartment(e.target.value)}
                  placeholder="e.g., Central Governance"
                />
              </div>
              <Textarea
                label="Bio / Responsibility Notes"
                value={adminBio}
                onChange={(e) => setAdminBio(e.target.value)}
                rows={3}
              />
            </div>
            <div className="pt-2">
              <Button type="submit" loading={saveAdminProfileMutation.isPending}>
                Save Admin Profile
              </Button>
            </div>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (newPwd !== confirmPwd) {
                showToast('New passwords do not match', 'error');
                return;
              }
              changeAdminPwdMutation.mutate();
            }}
            className="rounded-card border border-brand-border bg-white p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-semibold text-brand-text">Change Admin Password</h2>
                <p className="text-xs text-brand-muted mt-0.5">
                  Updating your password revokes all active sessions across devices.
                </p>
              </div>
              <Input
                label="Current Password"
                type="password"
                required
                value={curPwd}
                onChange={(e) => setCurPwd(e.target.value)}
              />
              <Input
                label="New Password"
                type="password"
                required
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
              />
              <Input
                label="Confirm New Password"
                type="password"
                required
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
              />
            </div>
            <div className="pt-2">
              <Button type="submit" variant="outline" loading={changeAdminPwdMutation.isPending}>
                Update Password &amp; Sign Out
              </Button>
            </div>
          </form>

          <ActiveSessionsCard className="lg:col-span-2" />
        </div>
      )}

      {/* Drawer: Edit Role Permissions */}
      <Drawer
        open={Boolean(editingRole)}
        onClose={() => setEditingRole(null)}
        title={editingRole ? `Edit ${editingRole.name} Permissions` : 'Edit Role Permissions'}
        subtitle={editingRole ? `Role code: ${editingRole.code} (${selectedRolePerms.length} selected)` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingRole(null)}>
              Cancel
            </Button>
            <Button
              loading={saveRolePermsMutation.isPending}
              disabled={selectedRolePerms.length === 0}
              onClick={() =>
                editingRole &&
                saveRolePermsMutation.mutate({
                  roleId: editingRole.id,
                  permissionIds: selectedRolePerms,
                })
              }
            >
              Save Role Permissions
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {editingRole && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-brand-border bg-brand-light/40 px-3 py-2">
              <p className="text-xs text-brand-muted">
                Showing only <strong>{editingRole.name}</strong> role permissions.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const allCodes = roleFilteredPermissions.flatMap(([, p]) =>
                    p.map((item) => item.code),
                  );
                  setSelectedRolePerms(allCodes);
                }}
              >
                Select All
              </Button>
            </div>
          )}
          {roleFilteredPermissions.map(([moduleName, perms]) => (
            <div key={moduleName} className="space-y-2 border-b border-brand-border pb-3 last:border-b-0">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                {moduleName} Role Capabilities
              </p>
              <div className="space-y-1.5">
                {perms.map((perm) => (
                  <div
                    key={perm.code}
                    className="rounded-control border border-brand-border/70 px-3 py-1.5 hover:bg-brand-light/30"
                  >
                    <Checkbox
                      id={`role-${perm.code}`}
                      label={formatPermissionTitle(perm.code)}
                      checked={selectedRolePerms.includes(perm.code)}
                      onChange={(e) =>
                        setSelectedRolePerms((prev) => togglePermCode(prev, perm.code, e.target.checked))
                      }
                      className="min-h-[34px] font-medium"
                    />
                    {perm.description && (
                      <p className="pl-6 text-xs text-brand-muted -mt-0.5 pb-1">
                        {perm.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Drawer>

      {/* Drawer: Edit User Permissions */}
      <Drawer
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        title={editingUser ? `Permissions: ${editingUser.fullName}` : 'User Permissions'}
        subtitle={
          editingUser
            ? `${editingUser.email} • Role: ${editingUser.roles.join(', ')} (${selectedUserPerms.length} enabled)`
            : undefined
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingUser(null)}>
              Cancel
            </Button>
            <Button
              loading={saveUserPermsMutation.isPending}
              onClick={() =>
                editingUser &&
                saveUserPermsMutation.mutate({
                  userId: editingUser.id,
                  permissions: selectedUserPerms,
                })
              }
            >
              Save User Permissions
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="rounded-control border border-brand-border bg-brand-light/40 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-brand-muted">
              Ticked items match this user&apos;s active permissions from their{' '}
              <strong>{editingUser?.roles[0] ?? 'assigned'}</strong> role. Uncheck any module to
              restrict access for this user only.
            </p>
            {editingUser?.rolePermissions && (
              <Button
                size="sm"
                variant="outline"
                icon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => setSelectedUserPerms(editingUser.rolePermissions ?? [])}
                className="shrink-0"
              >
                Reset Defaults
              </Button>
            )}
          </div>
          {userFilteredPermissions.map(([moduleName, perms]) => (
            <div key={moduleName} className="space-y-2 border-b border-brand-border pb-3 last:border-b-0">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                {moduleName} Portal Permissions
              </p>
              <div className="space-y-1.5">
                {perms.map((perm) => (
                  <div
                    key={perm.code}
                    className="rounded-control border border-brand-border/70 px-3 py-1.5 hover:bg-brand-light/30"
                  >
                    <Checkbox
                      id={`user-${perm.code}`}
                      label={formatPermissionTitle(perm.code)}
                      checked={selectedUserPerms.includes(perm.code)}
                      onChange={(e) =>
                        setSelectedUserPerms((prev) => togglePermCode(prev, perm.code, e.target.checked))
                      }
                      className="min-h-[34px] font-medium"
                    />
                    {perm.description && (
                      <p className="pl-6 text-xs text-brand-muted -mt-0.5 pb-1">
                        {perm.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Drawer>

      {/* Drawer: Add New Master Permission */}
      <Drawer
        open={createPermOpen}
        onClose={() => setCreatePermOpen(false)}
        title="Add New Master Permission"
        subtitle="Creates a reusable permission row inside PostgreSQL permissions table"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreatePermOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={createPermMutation.isPending}
              disabled={newPermCode.trim().length < 3}
              onClick={() =>
                createPermMutation.mutate({
                  code: newPermCode.trim(),
                  module: newPermModule,
                  description: newPermDesc.trim() || undefined,
                })
              }
            >
              Create Permission
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label="Permission Code"
            required
            value={newPermCode}
            onChange={(e) => setNewPermCode(e.target.value)}
            placeholder="e.g., trainer.reports.export"
          />
          <Select
            label="Module"
            value={newPermModule}
            onChange={(e) => setNewPermModule(e.target.value as 'trainer' | 'applicant' | 'admin')}
            options={[
              { label: 'Trainer', value: 'trainer' },
              { label: 'Applicant', value: 'applicant' },
              { label: 'Admin', value: 'admin' },
            ]}
          />
          <Textarea
            label="Description"
            value={newPermDesc}
            onChange={(e) => setNewPermDesc(e.target.value)}
            placeholder="Describe what action this permission unlocks..."
            rows={3}
          />
        </div>
      </Drawer>
    </div>
  );
};
