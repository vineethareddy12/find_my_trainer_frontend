import React from 'react';
import { Bell, Building2, CalendarCheck, LayoutDashboard, Search, Settings, Star, UserCircle } from 'lucide-react';
import { PortalShell } from '../../../shared/layouts/PortalShell';
import { NavItem } from '../../../shared/layouts/Sidebar';

const APPLICANT_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/applicant/dashboard', icon: <LayoutDashboard className="h-4 w-4" />, section: 'Overview' },
  { label: 'Find Trainers', to: '/applicant/find-trainers', icon: <Search className="h-4 w-4" />, section: 'Discovery' },
  { label: 'My Bookings', to: '/applicant/bookings', icon: <CalendarCheck className="h-4 w-4" />, section: 'Discovery' },
  { label: 'Corporate Training', to: '/applicant/corporate', icon: <Building2 className="h-4 w-4" />, section: 'Discovery' },
  { label: 'Reviews & Ratings', to: '/applicant/reviews', icon: <Star className="h-4 w-4" />, section: 'Activity' },
  { label: 'Notifications', to: '/applicant/notifications', icon: <Bell className="h-4 w-4" />, section: 'Activity' },
  { label: 'My Profile', to: '/applicant/profile', icon: <UserCircle className="h-4 w-4" />, section: 'Account' },
  { label: 'Account Settings', to: '/applicant/settings', icon: <Settings className="h-4 w-4" />, section: 'Account' },
];

export const ApplicantLayout: React.FC = () => {
  return (
    <PortalShell
      portalLabel="Applicant Portal"
      navItems={APPLICANT_NAV_ITEMS}
      settingsPath="/applicant/settings"
      notificationsPath="/applicant/notifications"
    />
  );
};
