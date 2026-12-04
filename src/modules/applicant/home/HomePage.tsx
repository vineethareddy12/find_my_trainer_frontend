import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  GraduationCap,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, LoadingSkeleton, TrainerCard } from '../../../shared/components';
import { useAuthStore } from '../../../shared/stores/authStore';
import { publicApi } from '../../public/services/publicApi';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Discover Verified Trainers',
    desc: 'Filter vetted specialists by skill, delivery mode, batch capacity, and watch Admin-approved demo videos.',
  },
  {
    step: '02',
    title: 'Submit Booking Request',
    desc: 'Choose 1-on-1, small batch, group, or corporate cohorts with explicit timezone and target learning goals.',
  },
  {
    step: '03',
    title: 'Admin Quality Review',
    desc: 'Operations coordinates trainer availability, pricing transparency, and assigns request code MT-YYYY-NNNNN.',
  },
  {
    step: '04',
    title: 'Trainer Slot Confirmation',
    desc: 'Assigned trainer validates syllabus alignment and schedule readiness — or Admin routes an alternative.',
  },
  {
    step: '05',
    title: 'Confirmed & Delivered',
    desc: 'Admin issues official confirmation with locked capacity and live meeting or classroom venue links.',
  },
];

const HERO_TRUST_BADGES = [
  { icon: ShieldCheck, label: 'Two-Stage Admin Vetted' },
  { icon: Video, label: 'Approved Video Demos' },
  { icon: CalendarCheck, label: 'Conflict-Free Scheduling' },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [searchQ, setSearchQ] = useState('');
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [selectedMode, setSelectedMode] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['public-skills-home'],
    queryFn: () => publicApi.listSkills(),
  });

  const { data: featuredData, isLoading: loadingTrainers } = useQuery({
    queryKey: ['public-featured-trainers'],
    queryFn: () => publicApi.listTrainers({ limit: 3, sort: 'relevance' }),
  });

  const allSkills = categories.flatMap((c) => c.skills);

  const portalTarget = user?.roles.includes('ADMIN')
    ? '/admin/dashboard'
    : user?.roles.includes('TRAINER')
      ? '/trainer/dashboard'
      : '/applicant/dashboard';

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQ.trim()) params.set('q', searchQ.trim());
    if (selectedSkillId) params.set('skillId', selectedSkillId);
    if (selectedMode) params.set('trainingMode', selectedMode);
    navigate(`/trainers${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="bg-white overflow-x-hidden">
      {/* 1. Editorial Split-Visual Hero Section */}
      <section className="relative bg-gradient-to-br from-brand-light via-white to-[#F5E8E8]/55 border-b border-brand-border pt-10 pb-14 sm:pt-14 sm:pb-20 px-4 sm:px-6">
        <div className="max-w-[1260px] mx-auto space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Hero Copy & Primary Actions */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-brand-border text-xs font-semibold text-brand-primary shadow-sm">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                Curated Industry Experts • Admin-Governed Quality
              </div>

              <h1 className="text-3xl sm:text-[44px] font-bold text-brand-text leading-[1.13] tracking-tight">
                Discover Verified Trainers.{' '}
                <span className="text-brand-primary block sm:inline">
                  Learn Skills. Grow Together.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-brand-muted leading-relaxed max-w-xl">
                Connect with credential-checked industry specialists for 1-on-1 mentorship, small
                batches, and enterprise team bootcamps — preview real teaching demos before booking.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
                <Link to="/trainers" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto shadow-sm"
                    icon={<Search className="h-4 w-4" />}
                  >
                    Explore Verified Trainers
                  </Button>
                </Link>
                <Link to="/demos" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto bg-white"
                    icon={<PlayCircle className="h-4 w-4" />}
                  >
                    Watch Skill Demos
                  </Button>
                </Link>
                {user && (
                  <Link to={portalTarget} className="w-full sm:w-auto">
                    <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                      Open My Portal
                    </Button>
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-brand-border/80">
                {HERO_TRUST_BADGES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex items-center gap-2 text-xs font-medium text-brand-text">
                      <span className="h-7 w-7 rounded-full bg-[#F5E8E8] text-brand-primary flex items-center justify-center shrink-0">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Hero Right Visual Frame */}
            <div className="lg:col-span-6">
              <div className="relative rounded-card border border-brand-border bg-white p-2 sm:p-2.5 shadow-md">
                <div className="relative overflow-hidden rounded-[8px] aspect-[16/10] bg-brand-light">
                  <img
                    src="/images/hero-training.jpg"
                    alt="Senior technical trainer conducting an interactive live hybrid training workshop"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

                  <div className="absolute top-3 right-3 rounded-full bg-white/95 backdrop-blur-sm border border-brand-border px-3 py-1 text-[11px] font-semibold text-brand-primary flex items-center gap-1.5 shadow-sm">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Two-Stage Verified
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm rounded-[8px] bg-white/95 backdrop-blur-md border border-brand-border px-3.5 py-2.5 shadow-sm flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-primary">
                        Live Hybrid &amp; Online Delivery
                      </p>
                      <p className="text-xs font-semibold text-brand-text truncate">
                        1-on-1, Batch &amp; Enterprise Programs
                      </p>
                    </div>
                    <span className="h-8 w-8 rounded-full bg-brand-primary text-white flex items-center justify-center shrink-0">
                      <Award className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Anchored Marketplace Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="rounded-card border border-brand-border bg-white p-4 sm:p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
          >
            <div className="md:col-span-5 relative">
              <label className="sr-only" htmlFor="home-search-input">
                Search skill or trainer
              </label>
              <Search className="h-4 w-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="home-search-input"
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search skill, trainer name, or city (e.g. React, Java)..."
                className="w-full h-11 pl-10 pr-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text placeholder:text-brand-muted focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="Filter by skill"
                value={selectedSkillId}
                onChange={(e) => setSelectedSkillId(e.target.value)}
                className="w-full h-11 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              >
                <option value="">All Skills</option>
                {allSkills.map((sk) => (
                  <option key={sk.id} value={sk.id}>
                    {sk.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="Filter by delivery mode"
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value)}
                className="w-full h-11 px-3 text-sm rounded-[8px] border border-brand-border bg-white text-brand-text focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              >
                <option value="">Any Mode</option>
                <option value="ONLINE">Online</option>
                <option value="OFFLINE">Offline</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <Button type="submit" fullWidth size="md" className="h-11">
                Search Trainers
              </Button>
            </div>
          </form>
        </div>
      </section>

      {/* 2. Dedicated Role Portals Overview */}
      <section className="py-14 px-4 sm:px-6 border-b border-brand-border bg-white">
        <div className="max-w-[1260px] mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Three Purpose-Built Portals
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-brand-text">
              Built for Learners, Teams &amp; Expert Trainers
            </h2>
            <p className="text-sm text-brand-muted">
              Every engagement runs inside a structured, transparent workspace coordinated by Admin operations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-card border border-brand-border bg-brand-light/35 hover:bg-brand-light/65 transition-colors p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-[10px] bg-[#F5E8E8] border border-brand-border flex items-center justify-center text-brand-primary">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-brand-text">Students &amp; Professionals</h3>
                <p className="text-sm text-brand-muted leading-relaxed">
                  Watch verified teaching demos, compare specialist offerings side-by-side, and track
                  booking confirmations with clear schedule timezones.
                </p>
              </div>
              <Link
                to="/trainers"
                className="text-sm font-semibold text-brand-primary hover:text-brand-secondary inline-flex items-center gap-1.5"
              >
                Find a Trainer <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-card border border-brand-border bg-brand-light/35 hover:bg-brand-light/65 transition-colors p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-[10px] bg-[#F5E8E8] border border-brand-border flex items-center justify-center text-brand-primary">
                  <Building2 className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-brand-text">Corporate &amp; Team L&amp;D</h3>
                <p className="text-sm text-brand-muted leading-relaxed">
                  Submit custom upskilling briefs, review Admin-shortlisted trainer options, approve
                  itemized quotations, and finalize multi-seat workshops.
                </p>
              </div>
              <Link
                to="/corporate-training"
                className="text-sm font-semibold text-brand-primary hover:text-brand-secondary inline-flex items-center gap-1.5"
              >
                Explore Corporate Solutions <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-card border border-brand-border bg-brand-light/35 hover:bg-brand-light/65 transition-colors p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-[10px] bg-[#F5E8E8] border border-brand-border flex items-center justify-center text-brand-primary">
                  <Users className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-brand-text">Verified Trainers</h3>
                <p className="text-sm text-brand-muted leading-relaxed">
                  Showcase verified credentials, upload skill demos to Cloudinary, publish course
                  batches &amp; availability slots, and deliver vetted sessions.
                </p>
              </div>
              <Link
                to="/register"
                className="text-sm font-semibold text-brand-primary hover:text-brand-secondary inline-flex items-center gap-1.5"
              >
                Apply as a Trainer <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Visual Split Section: Video-First Verification & Live Mentorship */}
      <section className="py-14 sm:py-16 px-4 sm:px-6 bg-brand-light/40 border-b border-brand-border">
        <div className="max-w-[1260px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="rounded-card border border-brand-border bg-white p-2 shadow-sm">
              <div className="overflow-hidden rounded-[8px] aspect-[16/10]">
                <img
                  src="/images/mentorship-online.jpg"
                  alt="Learner attending a 1-on-1 live online technical mentoring session"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-brand-border text-xs font-semibold text-brand-primary">
              <PlayCircle className="h-3.5 w-3.5" />
              Demo-Gated Marketplace
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-brand-text leading-tight">
              Evaluate Teaching Clarity &amp; Depth Before You Book
            </h2>
            <p className="text-sm sm:text-base text-brand-muted leading-relaxed">
              Every published trainer uploads skill-specific teaching demonstrations that pass Admin
              review before appearing publicly. Watch live pedagogy in action rather than guessing from
              bullet-point resumes alone.
            </p>
            <ul className="space-y-2.5 text-sm text-brand-text">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-brand-primary shrink-0 mt-1" />
                <span>Skill-linked teaching clips verified for audio, pacing, and practical depth.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-brand-primary shrink-0 mt-1" />
                <span>Real-time timezone conversion and verified weekly slot availability.</span>
              </li>
            </ul>
            <div className="pt-1">
              <Link to="/demos">
                <Button size="md" icon={<PlayCircle className="h-4 w-4" />}>
                  Browse Approved Video Demos
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Popular Skill Categories */}
      {categories.length > 0 && (
        <section className="py-14 px-4 sm:px-6 bg-white border-b border-brand-border">
          <div className="max-w-[1260px] mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-brand-text">Popular Skill Categories</h2>
                <p className="text-sm text-brand-muted mt-1">
                  Click any technology track to filter published specialists.
                </p>
              </div>
              <Link
                to="/trainers"
                className="text-sm font-semibold text-brand-primary hover:underline inline-flex items-center gap-1"
              >
                Explore all filters <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/trainers?categoryId=${cat.id}`}
                  className="rounded-card border border-brand-border bg-white p-5 hover:border-brand-primary hover:bg-brand-light/25 transition-all flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-brand-text">{cat.name}</h3>
                      <ArrowRight className="h-4 w-4 text-brand-primary shrink-0" />
                    </div>
                    {cat.description && (
                      <p className="text-xs text-brand-muted mt-1 line-clamp-2">{cat.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.skills.slice(0, 4).map((sk) => (
                      <Badge key={sk.id} variant="neutral">
                        {sk.name}
                      </Badge>
                    ))}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Featured Verified Trainers */}
      <section className="py-14 px-4 sm:px-6 bg-brand-light/40 border-b border-brand-border">
        <div className="max-w-[1260px] mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-brand-text">Featured Verified Trainers</h2>
              <p className="text-sm text-brand-muted mt-1">
                Admin-verified experts published and open for booking requests.
              </p>
            </div>
            <Link
              to="/trainers"
              className="text-sm font-semibold text-brand-primary hover:underline inline-flex items-center gap-1"
            >
              View all trainers <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingTrainers ? (
            <LoadingSkeleton variant="card" rows={3} />
          ) : featuredData && featuredData.items.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredData.items.map((trainer) => (
                <TrainerCard
                  key={trainer.id}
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
                  onViewProfile={() => navigate(`/trainers/${trainer.id}`)}
                  onRequestBooking={() => navigate(`/trainers/${trainer.id}?book=1`)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-card border border-brand-border bg-white p-8 text-center space-y-3">
              <p className="text-sm font-medium text-brand-text">
                Verified trainers are currently onboarding and completing Admin checks.
              </p>
              <Link to="/register">
                <Button size="sm" variant="outline">
                  Create Account
                </Button>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 6. Centralized Booking Workflow */}
      <section className="py-14 px-4 sm:px-6 bg-white border-b border-brand-border">
        <div className="max-w-[1260px] mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Transparent Governance
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-brand-text">
              How Centralized Booking Works
            </h2>
            <p className="text-sm text-brand-muted">
              Every engagement follows an audited 5-step flow so schedules, pricing, and batch seats stay guaranteed.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-card border border-brand-border bg-brand-light/40 p-5 space-y-2.5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary text-white text-xs font-bold tabular-nums">
                  {item.step}
                </span>
                <h3 className="text-sm font-semibold text-brand-text">{item.title}</h3>
                <p className="text-xs text-brand-muted leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Rich Enterprise Showcase Banner */}
      <section className="py-14 px-4 sm:px-6 bg-white">
        <div className="max-w-[1260px] mx-auto rounded-card border border-brand-border bg-brand-primary text-white overflow-hidden shadow-md grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-semibold text-white">
              <Building2 className="h-3.5 w-3.5" />
              Enterprise &amp; Team Upskilling
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight text-white">
              Need Custom Corporate Batches or Multi-Week Engineering Bootcamps?
            </h2>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
              Submit your technology goals and team headcount. Our Admin operations desk shortlists
              verified industry experts, prepares itemized quotations, and guarantees schedule integrity.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link to="/corporate-training" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto !bg-white !text-brand-primary hover:!bg-brand-light border-0 font-semibold"
                >
                  Corporate Solutions
                </Button>
              </Link>
              <Link to="/trainers?applicantType=CORPORATE" className="w-full sm:w-auto">
                <Button
                  variant="ghost"
                  size="lg"
                  className="w-full sm:w-auto !bg-transparent !border !border-white/80 !text-white hover:!bg-white/15"
                >
                  Browse Corporate Trainers
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 h-full min-h-[240px]">
            <img
              src="/images/corporate-cohort.jpg"
              alt="Corporate engineering team collaborating during an interactive upskilling workshop"
              className="w-full h-full object-cover min-h-[240px] max-h-[360px]"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
