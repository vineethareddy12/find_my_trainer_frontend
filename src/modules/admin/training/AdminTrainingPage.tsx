import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Eye, Layers, RotateCcw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  DataTable,
  DataTableColumn,
  Drawer,
  ErrorState,
  Input,
  LoadingSkeleton,
  Modal,
  MultiSelect,
  PageHeader,
  SearchBar,
  Select,
  StatusBadge,
  Switch,
  Tabs,
  Textarea,
} from '../../../shared/components';
import { useToastStore } from '../../../shared/components/ToastNotification';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { apiClient, getApiErrorMessage } from '../../../shared/services/apiClient';
import { ApiSuccessResponse, PaginationMeta } from '../../../shared/types/api.types';

interface AdminOfferingRow {
  id: string;
  trainerProfileId: string;
  trainerName: string;
  trainerEmail: string;
  trainerAccountStatus: string;
  skillName: string;
  categoryName: string;
  trainingMode: 'ONLINE' | 'OFFLINE';
  trainingType: 'ONE_TO_ONE' | 'SMALL_BATCH' | 'GROUP' | 'CORPORATE';
  title: string;
  description: string | null;
  courseDurationValue: number;
  courseDurationUnit: string;
  totalSessions: number;
  price: number;
  adminDisplayPrice: number | null;
  currency: string;
  minBatchSize: number;
  maxBatchSize: number;
  isActive: boolean;
  complianceNotes: string | null;
  availabilityRulesCount: number;
  openBatchesCount: number;
}

interface TrainingConfigPayload {
  supportedModes: Array<'ONLINE' | 'OFFLINE'>;
  defaultPlatforms: string[];
  defaultTimeZone: string;
  supportedCurrencies: string[];
  minOfferingPrice: number;
  batchPresets: Record<
    'ONE_TO_ONE' | 'SMALL_BATCH' | 'GROUP' | 'CORPORATE',
    { min: number; max: number; editable: boolean }
  >;
  pricingNote: string;
}

interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  skillsCount: number;
  totalOfferings: number;
  activeOfferings: number;
  onlineOfferings: number;
  offlineOfferings: number;
}

export const AdminTrainingPage: React.FC = () => {
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.showToast);
  const [searchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState('offerings');
  const [search, setSearch] = useState(() => searchParams.get('search') || '');
  const [modeFilter, setModeFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) {
      setSearch(q);
      setActiveTab('offerings');
      setPage(1);
    }
  }, [searchParams]);

  const resetOfferingsFilters = () => {
    setSearch('');
    setModeFilter('');
    setTypeFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const [inspectRow, setInspectRow] = useState<AdminOfferingRow | null>(null);
  const [adminDisplayPriceInput, setAdminDisplayPriceInput] = useState('');
  const [complianceModal, setComplianceModal] = useState<{
    row: AdminOfferingRow;
    nextActive: boolean;
  } | null>(null);
  const [complianceNotes, setComplianceNotes] = useState('');

  const offeringsQuery = useQuery({
    queryKey: ['admin', 'offerings', page, debouncedSearch, modeFilter, typeFilter, statusFilter],
    enabled: activeTab === 'offerings',
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<ApiSuccessResponse<AdminOfferingRow[]>>('/admin/offerings', {
        params: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          trainingMode: modeFilter || undefined,
          trainingType: typeFilter || undefined,
          isActive: statusFilter || undefined,
        },
      });
      return { items: res.data.data, meta: res.data.meta as PaginationMeta };
    },
  });

  const configQuery = useQuery({
    queryKey: ['admin', 'training-config'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{
          config: TrainingConfigPayload;
          categoriesSummary: CategorySummary[];
        }>
      >('/admin/training-config');
      return res.data.data;
    },
  });

  const [configDraft, setConfigDraft] = useState<TrainingConfigPayload | null>(null);
  useEffect(() => {
    if (configQuery.data?.config && !configDraft) {
      setConfigDraft(configQuery.data.config);
    }
  }, [configQuery.data, configDraft]);

  const complianceMutation = useMutation({
    mutationFn: ({ id, isActive, notes }: { id: string; isActive: boolean; notes?: string | null }) =>
      apiClient.patch(`/admin/offerings/${id}/compliance`, {
        isActive,
        complianceNotes: notes || null,
      }),
    onSuccess: async () => {
      showToast('Offering compliance status updated', 'success');
      setComplianceModal(null);
      setComplianceNotes('');
      setInspectRow(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'offerings'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const displayPricingMutation = useMutation({
    mutationFn: ({ id, adminDisplayPrice }: { id: string; adminDisplayPrice: number | null }) =>
      apiClient.patch<ApiSuccessResponse<AdminOfferingRow>>(`/admin/offerings/${id}/pricing`, {
        adminDisplayPrice,
      }),
    onSuccess: async (res) => {
      showToast('Applicant display price updated', 'success');
      setInspectRow(res.data.data);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'offerings'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const saveConfigMutation = useMutation({
    mutationFn: (payload: TrainingConfigPayload) => apiClient.put('/admin/training-config', payload),
    onSuccess: async () => {
      showToast('Platform training configuration updated', 'success');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'training-config'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'audit-logs'] }),
      ]);
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const offeringColumns: DataTableColumn<AdminOfferingRow>[] = [
    {
      key: 'title',
      header: 'Offering & Skill',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-semibold text-brand-text">{r.title}</p>
          <p className="text-xs text-brand-primary">
            {r.skillName} · {r.categoryName}
          </p>
        </div>
      ),
    },
    {
      key: 'trainer',
      header: 'Trainer',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-medium text-brand-text">{r.trainerName}</p>
          <p className="text-xs text-brand-muted break-all">{r.trainerEmail}</p>
        </div>
      ),
    },
    {
      key: 'format',
      header: 'Mode & Format',
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge>{r.trainingMode}</Badge>
          <Badge variant="info">{r.trainingType.replace(/_/g, ' ')}</Badge>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'Capacity & Pricing',
      render: (r) => (
        <div className="text-xs tabular-nums space-y-0.5">
          <p className="text-brand-muted">
            Trainer Quoted:{' '}
            <strong className="text-brand-text">
              {r.currency} {r.price.toLocaleString()}
            </strong>
          </p>
          <p className="text-brand-primary font-semibold">
            Applicant Price:{' '}
            {r.adminDisplayPrice !== null
              ? `${r.currency} ${r.adminDisplayPrice.toLocaleString()}`
              : 'Quote on Booking'}
          </p>
          <p className="text-brand-muted">
            {r.minBatchSize === r.maxBatchSize
              ? `${r.maxBatchSize} seat`
              : `${r.minBatchSize}–${r.maxBatchSize} seats`}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];

  const categoryColumns: DataTableColumn<CategorySummary>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (c) => <span className="font-semibold text-brand-text">{c.name}</span>,
    },
    {
      key: 'skills',
      header: 'Skills',
      render: (c) => <span className="tabular-nums">{c.skillsCount}</span>,
    },
    {
      key: 'offerings',
      header: 'Active / Total Offerings',
      render: (c) => (
        <span className="tabular-nums font-medium text-brand-primary">
          {c.activeOfferings} / {c.totalOfferings}
        </span>
      ),
    },
    {
      key: 'modes',
      header: 'Online / Offline Split',
      render: (c) => (
        <span className="text-xs text-brand-muted tabular-nums">
          {c.onlineOfferings} Online · {c.offlineOfferings} Offline
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge status={c.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training Management & Platform Configuration"
        description="Govern trainer offerings across the catalog and configure platform modes, capacity rules, and pricing guidelines."
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Training Management' }]}
      />

      <Tabs
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { label: 'Training Offerings', value: 'offerings', count: offeringsQuery.data?.meta.total },
          { label: 'Course Categories', value: 'categories' },
          { label: 'Training Modes', value: 'modes' },
          { label: 'Individual / Batch / Corporate', value: 'capacities' },
          { label: 'Pricing Configuration', value: 'pricing' },
        ]}
      />

      {activeTab === 'offerings' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <SearchBar
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search title, skill, trainer..."
            />
            <Select
              aria-label="Filter mode"
              options={[
                { label: 'All Modes', value: '' },
                { label: 'Online', value: 'ONLINE' },
                { label: 'Offline', value: 'OFFLINE' },
              ]}
              value={modeFilter}
              onChange={(e) => {
                setModeFilter(e.target.value);
                setPage(1);
              }}
            />
            <Select
              aria-label="Filter format"
              options={[
                { label: 'All Formats', value: '' },
                { label: 'One-to-One', value: 'ONE_TO_ONE' },
                { label: 'Small Batch', value: 'SMALL_BATCH' },
                { label: 'Group', value: 'GROUP' },
                { label: 'Corporate', value: 'CORPORATE' },
              ]}
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
            />
            <Select
              aria-label="Filter status"
              options={[
                { label: 'All Statuses', value: '' },
                { label: 'Active Only', value: 'true' },
                { label: 'Inactive Only', value: 'false' },
              ]}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            />
            <Button
              variant="outline"
              icon={<RotateCcw className="h-4 w-4" />}
              disabled={!search && !modeFilter && !typeFilter && !statusFilter}
              onClick={resetOfferingsFilters}
              fullWidth
            >
              Reset Filters
            </Button>
          </div>

          <DataTable
            columns={offeringColumns}
            rows={offeringsQuery.data?.items ?? []}
            rowKey={(r) => r.id}
            loading={offeringsQuery.isLoading}
            error={offeringsQuery.error ? getApiErrorMessage(offeringsQuery.error) : null}
            onRetry={() => offeringsQuery.refetch()}
            emptyTitle="No training offerings found"
            emptyDescription="Offerings published by approved trainers will appear here for governance."
            pagination={
              offeringsQuery.data?.meta
                ? {
                    page: offeringsQuery.data.meta.page,
                    totalPages: offeringsQuery.data.meta.totalPages,
                    totalItems: offeringsQuery.data.meta.total,
                    onPageChange: setPage,
                  }
                : undefined
            }
            rowActions={(row) => (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Eye className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setInspectRow(row);
                    setAdminDisplayPriceInput(
                      row.adminDisplayPrice !== null ? String(row.adminDisplayPrice) : '',
                    );
                  }}
                >
                  Inspect
                </Button>
                <Button
                  size="sm"
                  variant={row.isActive ? 'ghost' : 'primary'}
                  icon={
                    row.isActive ? (
                      <ShieldAlert className="h-3.5 w-3.5 text-[#B91C1C]" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )
                  }
                  onClick={() => {
                    setComplianceModal({ row, nextActive: !row.isActive });
                    setComplianceNotes(row.complianceNotes || '');
                  }}
                >
                  {row.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            )}
          />
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-card border border-brand-border bg-white p-4">
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-brand-primary" />
              <div>
                <h2 className="text-sm font-semibold text-brand-text">
                  Course Categories &amp; Offering Adoption
                </h2>
                <p className="text-xs text-brand-muted">
                  Categories and underlying skills are maintained centrally in Skills &amp; Categories.
                </p>
              </div>
            </div>
            <Link to="/admin/skills">
              <Button size="sm" variant="outline">
                Manage Skills &amp; Categories
              </Button>
            </Link>
          </div>

          <DataTable
            columns={categoryColumns}
            rows={configQuery.data?.categoriesSummary ?? []}
            rowKey={(c) => c.id}
            loading={configQuery.isLoading}
            error={configQuery.error ? getApiErrorMessage(configQuery.error) : null}
            onRetry={() => configQuery.refetch()}
            emptyTitle="No categories configured"
            emptyDescription="Create categories in Skills & Categories."
          />
        </div>
      )}

      {(activeTab === 'modes' || activeTab === 'capacities' || activeTab === 'pricing') && (
        <>
          {configQuery.isLoading || !configDraft ? (
            <LoadingSkeleton rows={4} />
          ) : configQuery.error ? (
            <ErrorState
              message={getApiErrorMessage(configQuery.error)}
              onRetry={() => configQuery.refetch()}
            />
          ) : (
            <div className="rounded-card border border-brand-border bg-white p-5 space-y-5">
              {activeTab === 'modes' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-brand-primary font-semibold text-base">
                    <BookOpen className="h-4 w-4" />
                    <span>Platform Training Modes Configuration</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <MultiSelect
                      label="Enabled Delivery Modes"
                      options={[
                        { label: 'Online', value: 'ONLINE' },
                        { label: 'Offline / Classroom', value: 'OFFLINE' },
                      ]}
                      value={configDraft.supportedModes}
                      onChange={(vals) =>
                        setConfigDraft((prev) =>
                          prev
                            ? { ...prev, supportedModes: vals as Array<'ONLINE' | 'OFFLINE'> }
                            : prev,
                        )
                      }
                    />
                    <Select
                      label="Default Platform Time Zone"
                      options={[
                        { label: 'Asia/Kolkata (IST)', value: 'Asia/Kolkata' },
                        { label: 'UTC', value: 'UTC' },
                        { label: 'America/New_York', value: 'America/New_York' },
                        { label: 'Europe/London', value: 'Europe/London' },
                      ]}
                      value={configDraft.defaultTimeZone}
                      onChange={(e) =>
                        setConfigDraft((prev) =>
                          prev ? { ...prev, defaultTimeZone: e.target.value } : prev,
                        )
                      }
                    />
                  </div>
                  <MultiSelect
                    label="Recommended Online Meeting Platforms"
                    options={[
                      { label: 'Zoom', value: 'Zoom' },
                      { label: 'Google Meet', value: 'Google Meet' },
                      { label: 'MS Teams', value: 'MS Teams' },
                      { label: 'Webex', value: 'Webex' },
                    ]}
                    value={configDraft.defaultPlatforms}
                    onChange={(vals) =>
                      setConfigDraft((prev) => (prev ? { ...prev, defaultPlatforms: vals } : prev))
                    }
                  />
                </div>
              )}

              {activeTab === 'capacities' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-brand-text">
                      Individual / Batch / Corporate Capacity Policies
                    </h2>
                    <p className="text-xs text-brand-muted">
                      Control recommended capacities and whether trainers may customize ONE_TO_ONE above 1 seat.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(['ONE_TO_ONE', 'SMALL_BATCH', 'GROUP', 'CORPORATE'] as const).map((key) => {
                      const preset = configDraft.batchPresets[key];
                      return (
                        <div
                          key={key}
                          className="rounded-control border border-brand-border bg-brand-light/40 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm text-brand-primary">
                              {key.replace(/_/g, ' ')}
                            </span>
                            <Switch
                              label="Allow Custom Size"
                              checked={preset.editable}
                              onChange={(val) =>
                                setConfigDraft((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        batchPresets: {
                                          ...prev.batchPresets,
                                          [key]: { ...prev.batchPresets[key], editable: val },
                                        },
                                      }
                                    : prev,
                                )
                              }
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <Input
                              label="Min Seats"
                              type="number"
                              min={1}
                              value={String(preset.min)}
                              onChange={(e) =>
                                setConfigDraft((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        batchPresets: {
                                          ...prev.batchPresets,
                                          [key]: {
                                            ...prev.batchPresets[key],
                                            min: Number(e.target.value || 1),
                                          },
                                        },
                                      }
                                    : prev,
                                )
                              }
                            />
                            <Input
                              label="Max Seats"
                              type="number"
                              min={1}
                              value={String(preset.max)}
                              onChange={(e) =>
                                setConfigDraft((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        batchPresets: {
                                          ...prev.batchPresets,
                                          [key]: {
                                            ...prev.batchPresets[key],
                                            max: Number(e.target.value || 1),
                                          },
                                        },
                                      }
                                    : prev,
                                )
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'pricing' && (
                <div className="space-y-4">
                  <h2 className="text-base font-semibold text-brand-text">
                    Pricing &amp; Currency Guidelines
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <MultiSelect
                      label="Supported Currencies"
                      options={[
                        { label: 'INR (₹)', value: 'INR' },
                        { label: 'USD ($)', value: 'USD' },
                        { label: 'EUR (€)', value: 'EUR' },
                        { label: 'GBP (£)', value: 'GBP' },
                      ]}
                      value={configDraft.supportedCurrencies}
                      onChange={(vals) =>
                        setConfigDraft((prev) =>
                          prev ? { ...prev, supportedCurrencies: vals } : prev,
                        )
                      }
                    />
                    <Input
                      label="Recommended Minimum Offering Price"
                      type="number"
                      min={0}
                      value={String(configDraft.minOfferingPrice)}
                      onChange={(e) =>
                        setConfigDraft((prev) =>
                          prev
                            ? { ...prev, minOfferingPrice: Number(e.target.value || 0) }
                            : prev,
                        )
                      }
                    />
                  </div>
                  <Textarea
                    label="Platform Pricing Guideline Note"
                    value={configDraft.pricingNote}
                    onChange={(e) =>
                      setConfigDraft((prev) =>
                        prev ? { ...prev, pricingNote: e.target.value } : prev,
                      )
                    }
                  />
                </div>
              )}

              <div className="flex justify-end border-t border-brand-border pt-4">
                <Button
                  loading={saveConfigMutation.isPending}
                  onClick={() => configDraft && saveConfigMutation.mutate(configDraft)}
                >
                  Save Platform Configuration
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Inspect Offering Drawer */}
      <Drawer
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={inspectRow?.title || 'Offering Details'}
        subtitle={inspectRow ? `${inspectRow.trainerName} · ${inspectRow.skillName}` : undefined}
      >
        {inspectRow && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={inspectRow.isActive ? 'ACTIVE' : 'INACTIVE'} />
              <Badge>{inspectRow.trainingMode}</Badge>
              <Badge variant="info">{inspectRow.trainingType.replace(/_/g, ' ')}</Badge>
            </div>
            <div className="rounded-control border border-brand-border bg-brand-light p-3.5 space-y-1.5 text-xs tabular-nums">
              <p>
                <strong>Trainer Quoted Rate:</strong> {inspectRow.currency}{' '}
                {inspectRow.price.toLocaleString()}
              </p>
              <p>
                <strong>Applicant Display Price:</strong>{' '}
                {inspectRow.adminDisplayPrice !== null
                  ? `${inspectRow.currency} ${inspectRow.adminDisplayPrice.toLocaleString()}`
                  : 'Not set (Admin quotes at booking)'}
              </p>
              <p>
                <strong>Capacity:</strong> {inspectRow.minBatchSize} – {inspectRow.maxBatchSize}{' '}
                seats
              </p>
              <p>
                <strong>Duration:</strong> {inspectRow.courseDurationValue}{' '}
                {inspectRow.courseDurationUnit.toLowerCase()} ({inspectRow.totalSessions} sessions)
              </p>
              <p>
                <strong>Schedules Linked:</strong> {inspectRow.availabilityRulesCount} rules ·{' '}
                {inspectRow.openBatchesCount} batch groups
              </p>
            </div>
            <div className="rounded-control border border-brand-border p-3.5 space-y-2.5 bg-white">
              <p className="text-xs font-semibold text-brand-text">
                Set Official Applicant Display Price ({inspectRow.currency})
              </p>
              <Input
                label="Applicant Price (Leave blank for custom quote)"
                type="number"
                min={0}
                value={adminDisplayPriceInput}
                onChange={(e) => setAdminDisplayPriceInput(e.target.value)}
                placeholder="e.g., 10000"
              />
              <Button
                size="sm"
                fullWidth
                loading={displayPricingMutation.isPending}
                onClick={() =>
                  displayPricingMutation.mutate({
                    id: inspectRow.id,
                    adminDisplayPrice:
                      adminDisplayPriceInput.trim() === ''
                        ? null
                        : Number(adminDisplayPriceInput),
                  })
                }
              >
                Save Applicant Display Price
              </Button>
            </div>
            {inspectRow.description && (
              <div>
                <p className="text-xs font-semibold text-brand-muted uppercase mb-1">Curriculum</p>
                <p className="text-sm text-brand-text whitespace-pre-wrap">{inspectRow.description}</p>
              </div>
            )}
            {inspectRow.complianceNotes && (
              <div className="rounded-control border border-[#FECACA] bg-[#FEE2E2]/60 p-3 text-xs text-[#B91C1C]">
                <strong>Compliance Notes:</strong> {inspectRow.complianceNotes}
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Compliance Toggle Modal */}
      <Modal
        open={Boolean(complianceModal)}
        onClose={() => setComplianceModal(null)}
        title={
          complianceModal?.nextActive
            ? 'Activate Training Offering'
            : 'Deactivate Non-Compliant Offering'
        }
        subtitle={complianceModal?.row.title}
        footer={
          <>
            <Button variant="outline" onClick={() => setComplianceModal(null)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              variant={complianceModal?.nextActive ? 'primary' : 'danger'}
              loading={complianceMutation.isPending}
              onClick={() =>
                complianceModal &&
                complianceMutation.mutate({
                  id: complianceModal.row.id,
                  isActive: complianceModal.nextActive,
                  notes: complianceNotes,
                })
              }
              className="w-full sm:w-auto"
            >
              {complianceModal?.nextActive ? 'Confirm Activation' : 'Confirm Deactivation'}
            </Button>
          </>
        }
      >
        <Textarea
          label="Compliance Notes (Shown to Trainer)"
          placeholder="Explain policy, pricing, or description changes required..."
          value={complianceNotes}
          onChange={(e) => setComplianceNotes(e.target.value)}
        />
      </Modal>
    </div>
  );
};
