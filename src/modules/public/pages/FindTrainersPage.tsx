import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRightLeft, CheckSquare, Square, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  FilterPanel,
  LoadingSkeleton,
  Pagination,
  SearchBar,
  TrainerCard,
} from '../../../shared/components';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import { publicApi, PublicSortOption, PublicTrainersQuery, TrainingMode, TrainingType } from '../services/publicApi';

export interface FindTrainersPageProps {
  inPortal?: boolean;
}

export const FindTrainersPage: React.FC<FindTrainersPageProps> = ({ inPortal = false }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [searchText, setSearchText] = useState(searchParams.get('q') ?? '');
  const debouncedQ = useDebounce(searchText, 300);

  const [compareIds, setCompareIds] = useState<string[]>([]);

  const categoryId = searchParams.get('categoryId') ?? '';
  const skillId = searchParams.get('skillId') ?? '';
  const applicantType = (searchParams.get('applicantType') as 'INDIVIDUAL' | 'CORPORATE' | null) ?? '';
  const trainingMode = (searchParams.get('trainingMode') as TrainingMode | null) ?? '';
  const trainingType = (searchParams.get('trainingType') as TrainingType | null) ?? '';
  const minExperience = searchParams.get('minExperience') ?? '';
  const city = searchParams.get('city') ?? '';
  const language = searchParams.get('language') ?? '';
  const minBatchCapacity = searchParams.get('minBatchCapacity') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';
  const minRating = searchParams.get('minRating') ?? '';
  const availableFrom = searchParams.get('availableFrom') ?? '';
  const hasApprovedDemo = searchParams.get('hasApprovedDemo') === 'true';
  const sort = (searchParams.get('sort') as PublicSortOption | null) ?? 'relevance';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const updateParam = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(searchParams);
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchText('');
    setSearchParams(new URLSearchParams());
  };

  const queryParams: PublicTrainersQuery = useMemo(
    () => ({
      q: debouncedQ || undefined,
      categoryId: categoryId || undefined,
      skillId: skillId || undefined,
      applicantType: applicantType || undefined,
      trainingMode: trainingMode || undefined,
      trainingType: trainingType || undefined,
      minExperience: minExperience ? Number(minExperience) : undefined,
      city: city || undefined,
      language: language || undefined,
      minBatchCapacity: minBatchCapacity ? Number(minBatchCapacity) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minRating: minRating ? Number(minRating) : undefined,
      availableFrom: availableFrom || undefined,
      hasApprovedDemo: hasApprovedDemo ? true : undefined,
      sort,
      page,
      limit: 12,
    }),
    [
      debouncedQ,
      categoryId,
      skillId,
      applicantType,
      trainingMode,
      trainingType,
      minExperience,
      city,
      language,
      minBatchCapacity,
      maxPrice,
      minRating,
      availableFrom,
      hasApprovedDemo,
      sort,
      page,
    ],
  );

  const { data: categories = [] } = useQuery({
    queryKey: ['public-skills-catalog'],
    queryFn: () => publicApi.listSkills(),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-trainers', queryParams],
    queryFn: () => publicApi.listTrainers(queryParams),
  });

  const allSkills = useMemo(() => {
    if (!categoryId) return categories.flatMap((c) => c.skills);
    return categories.find((c) => c.id === categoryId)?.skills ?? [];
  }, [categories, categoryId]);

  const activeFilterCount = [
    categoryId,
    skillId,
    applicantType,
    trainingMode,
    trainingType,
    minExperience,
    city,
    language,
    minBatchCapacity,
    maxPrice,
    minRating,
    availableFrom,
    hasApprovedDemo ? 'true' : '',
  ].filter(Boolean).length;

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const renderFilterControls = () => (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-brand-text mb-1">Applicant Type</label>
        <select
          value={applicantType}
          onChange={(e) => updateParam('applicantType', e.target.value)}
          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        >
          <option value="">All (Individual &amp; Corporate)</option>
          <option value="INDIVIDUAL">Individual / Student</option>
          <option value="CORPORATE">Corporate / Team</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-brand-text mb-1">Skill Category</label>
        <select
          value={categoryId}
          onChange={(e) => {
            const next = new URLSearchParams(searchParams);
            if (e.target.value) next.set('categoryId', e.target.value);
            else next.delete('categoryId');
            next.delete('skillId');
            next.delete('page');
            setSearchParams(next);
          }}
          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-brand-text mb-1">Skill</label>
        <select
          value={skillId}
          onChange={(e) => updateParam('skillId', e.target.value)}
          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        >
          <option value="">All Skills</option>
          {allSkills.map((sk) => (
            <option key={sk.id} value={sk.id}>
              {sk.name} ({sk.trainerCount})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-brand-text mb-1">Training Mode</label>
        <select
          value={trainingMode}
          onChange={(e) => updateParam('trainingMode', e.target.value)}
          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        >
          <option value="">All Modes</option>
          <option value="ONLINE">Online</option>
          <option value="OFFLINE">Offline / Classroom</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-brand-text mb-1">Training Format</label>
        <select
          value={trainingType}
          onChange={(e) => updateParam('trainingType', e.target.value)}
          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        >
          <option value="">All Formats</option>
          <option value="ONE_TO_ONE">One-to-One</option>
          <option value="SMALL_BATCH">Small Batch</option>
          <option value="GROUP">Group</option>
          <option value="CORPORATE">Corporate</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-brand-text mb-1">City or Teaching Area</label>
        <input
          type="text"
          value={city}
          onChange={(e) => updateParam('city', e.target.value)}
          placeholder="e.g., Hyderabad, Bengaluru"
          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-medium text-brand-text mb-1">Min Exp (Yrs)</label>
          <input
            type="number"
            min={0}
            value={minExperience}
            onChange={(e) => updateParam('minExperience', e.target.value)}
            placeholder="0"
            className="w-full h-10 px-2.5 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-brand-text mb-1">Min Capacity</label>
          <input
            type="number"
            min={1}
            value={minBatchCapacity}
            onChange={(e) => updateParam('minBatchCapacity', e.target.value)}
            placeholder="1"
            className="w-full h-10 px-2.5 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-medium text-brand-text mb-1">Max Price</label>
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            placeholder="Any"
            className="w-full h-10 px-2.5 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-brand-text mb-1">Min Rating</label>
          <select
            value={minRating}
            onChange={(e) => updateParam('minRating', e.target.value)}
            className="w-full h-10 px-2 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
          >
            <option value="">Any</option>
            <option value="4">4.0+</option>
            <option value="4.5">4.5+</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-brand-text mb-1">Language</label>
        <input
          type="text"
          value={language}
          onChange={(e) => updateParam('language', e.target.value)}
          placeholder="e.g., English, Hindi"
          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-brand-text mb-1">Available From</label>
        <input
          type="date"
          value={availableFrom}
          onChange={(e) => updateParam('availableFrom', e.target.value)}
          className="w-full h-10 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
        />
      </div>

      <label className="flex items-center gap-2 pt-1 cursor-pointer text-sm text-brand-text">
        <input
          type="checkbox"
          checked={hasApprovedDemo}
          onChange={(e) => updateParam('hasApprovedDemo', e.target.checked ? 'true' : undefined)}
          className="h-4 w-4 accent-[#550000] rounded"
        />
        <span>Only trainers with approved demo</span>
      </label>
    </div>
  );

  return (
    <div className={inPortal ? 'space-y-6' : 'max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6'}>
      <div className="rounded-card bg-gradient-to-r from-brand-light via-white to-[#F5E8E8]/55 border border-brand-border p-5 sm:p-6 space-y-1.5">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-brand-border text-[11px] font-semibold text-brand-primary">
          Admin-Verified Directory
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-brand-text">Find Verified Trainers</h1>
        <p className="text-sm text-brand-muted max-w-3xl">
          Filter published, Admin-verified trainers by skill, teaching demo verification, delivery
          mode, batch capacity, schedule availability, and price.
        </p>
      </div>

      {/* Top Search & Sort Row */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex-1 max-w-2xl">
          <SearchBar
            value={searchText}
            onChange={(val) => {
              setSearchText(val);
              updateParam('q', val || undefined);
            }}
            placeholder="Search trainer name, skill (e.g. Java, React), course or city..."
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="sort-trainers" className="text-xs font-medium text-brand-muted whitespace-nowrap">
            Sort by
          </label>
          <select
            id="sort-trainers"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="h-11 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text"
          >
            <option value="relevance">Relevance</option>
            <option value="experience_desc">Experience (High to Low)</option>
            <option value="rating_desc">Rating (Highest First)</option>
            <option value="price_asc">Starting Price (Low to High)</option>
            <option value="price_desc">Starting Price (High to Low)</option>
          </select>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3">
          <FilterPanel
            title="Refine Search"
            onReset={resetAllFilters}
            activeCount={activeFilterCount}
          >
            {renderFilterControls()}
          </FilterPanel>
        </div>

        <div className="lg:col-span-9 space-y-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-brand-muted">
            <span className="tabular-nums">
              {data ? `${data.meta.total} verified trainer${data.meta.total === 1 ? '' : 's'} found` : 'Loading trainers...'}
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-brand-primary font-medium hover:underline"
              >
                Clear {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''}
              </button>
            )}
          </div>

          {isLoading ? (
            <LoadingSkeleton variant="card" rows={6} />
          ) : isError ? (
            <ErrorState message="Failed to load verified trainers." onRetry={() => refetch()} />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              title="No matching trainers found"
              description="Try broadening your search keywords or clearing a few active filters."
              action={
                <Button variant="outline" size="sm" onClick={resetAllFilters}>
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {data.items.map((trainer) => {
                  const isCompared = compareIds.includes(trainer.id);
                  return (
                    <div key={trainer.id} className="space-y-2">
                      <TrainerCard
                        name={trainer.fullName}
                        headline={trainer.headline ?? 'Verified Trainer'}
                        photoUrl={trainer.photoUrl}
                        experienceYears={trainer.experienceYears}
                        skills={trainer.skills.map((s) => s.name)}
                        modesLabel={trainer.modes.join(' & ') || 'Online'}
                        location={trainer.offlineCities[0] || trainer.city || undefined}
                        languages={trainer.languages}
                        rating={trainer.rating ?? undefined}
                        reviewCount={trainer.reviewCount}
                        startingPrice={trainer.startingPrice}
                        currency={trainer.currency}
                        hasApprovedDemo={trainer.hasApprovedDemo}
                        onViewProfile={() =>
                          navigate(inPortal ? `/applicant/trainers/${trainer.id}` : `/trainers/${trainer.id}`)
                        }
                        onRequestBooking={() =>
                          navigate(
                            inPortal ? `/applicant/trainers/${trainer.id}?book=1` : `/trainers/${trainer.id}?book=1`,
                          )
                        }
                      />
                      <div className="flex items-center justify-between px-1">
                        <button
                          type="button"
                          onClick={() => toggleCompare(trainer.id)}
                          disabled={!isCompared && compareIds.length >= 3}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-text hover:text-brand-primary disabled:opacity-40"
                        >
                          {isCompared ? (
                            <CheckSquare className="h-4 w-4 text-brand-primary" />
                          ) : (
                            <Square className="h-4 w-4 text-brand-muted" />
                          )}
                          <span>{isCompared ? 'Added to Compare' : 'Compare'}</span>
                        </button>
                        {trainer.upcomingSlotCount > 0 && (
                          <Badge variant="success">{trainer.upcomingSlotCount} open slots</Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <Pagination
                page={data.meta.page}
                totalPages={data.meta.totalPages}
                totalItems={data.meta.total}
                onPageChange={(nextPage) => updateParam('page', String(nextPage))}
              />
            </>
          )}
        </div>
      </div>

      {/* Floating Compare Tray */}
      {compareIds.length > 0 && (
        <div className="sticky bottom-4 z-30 rounded-card border border-brand-primary bg-white p-3.5 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-brand-text">
            <ArrowRightLeft className="h-4 w-4 text-brand-primary shrink-0" />
            <span>
              <strong>{compareIds.length}</strong> / 3 trainer{compareIds.length > 1 ? 's' : ''} selected for comparison
            </span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCompareIds([])}
              icon={<X className="h-3.5 w-3.5" />}
            >
              Clear
            </Button>
            <Button
              size="sm"
              disabled={compareIds.length < 2}
              onClick={() => navigate(`/trainers/compare?ids=${compareIds.join(',')}`)}
              className="flex-1 sm:flex-initial"
            >
              Compare ({compareIds.length})
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
