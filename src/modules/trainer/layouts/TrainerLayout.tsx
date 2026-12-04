import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CalendarCheck,
  ClipboardList,
  LayoutDashboard,
  Settings,
  UserCircle,
  Video,
} from 'lucide-react';
import { PortalShell } from '../../../shared/layouts/PortalShell';
import { NavItem } from '../../../shared/layouts/Sidebar';
import { apiClient } from '../../../shared/services/apiClient';
import { ApiSuccessResponse } from '../../../shared/types/api.types';

const TRAINER_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/trainer/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, section: 'Overview' },
  { label: 'My Profile', to: '/trainer/profile', icon: <UserCircle className="h-4 w-4" />, section: 'Onboarding' },
  { label: 'My Skills', to: '/trainer/skills', icon: <Award className="h-4 w-4" />, section: 'Onboarding' },
  { label: 'Demo Videos', to: '/trainer/demos', icon: <Video className="h-4 w-4" />, section: 'Onboarding' },
  { label: 'Training Offerings', to: '/trainer/offerings', icon: <BookOpen className="h-4 w-4" />, section: 'Offerings & Schedule' },
  { label: 'Availability', to: '/trainer/availability', icon: <Calendar className="h-4 w-4" />, section: 'Offerings & Schedule' },
  { label: 'Booking Requests', to: '/trainer/bookings', icon: <ClipboardList className="h-4 w-4" />, section: 'Bookings' },
  { label: 'My Sessions', to: '/trainer/sessions', icon: <CalendarCheck className="h-4 w-4" />, section: 'Bookings' },
  { label: 'Corporate Inquiries', to: '/trainer/corporate-inquiries', icon: <Building2 className="h-4 w-4" />, section: 'Bookings' },
  { label: 'Notifications', to: '/trainer/notifications', icon: <Bell className="h-4 w-4" />, section: 'Account' },
  { label: 'Account Settings', to: '/trainer/settings', icon: <Settings className="h-4 w-4" />, section: 'Account' },
];

export const TrainerLayout: React.FC = () => {
  const summaryQuery = useQuery({
    queryKey: ['trainer', 'dashboard'],
    refetchInterval: 10000,
    queryFn: async () => {
      const res = await apiClient.get<
        ApiSuccessResponse<{ profileCompletionPct: number; accountStatus: string }>
      >('/trainer/dashboard');
      return res.data.data;
    },
  });

  const pct = summaryQuery.data?.profileCompletionPct ?? 0;

  const completionWidget = (
    <div className="rounded-control border border-brand-border bg-brand-light p-3 space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-brand-text">Profile Completion</span>
        <span className="font-semibold text-brand-primary tabular-nums">{pct}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-brand-border overflow-hidden">
        <div
          className="h-full bg-brand-primary rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );

  return (
    <PortalShell
      portalLabel="Trainer Portal"
      navItems={TRAINER_NAV_ITEMS}
      settingsPath="/trainer/settings"
      notificationsPath="/trainer/notifications"
      sidebarTopWidget={completionWidget}
    />
  );
};
