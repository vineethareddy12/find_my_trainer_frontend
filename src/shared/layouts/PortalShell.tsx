import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/apiClient';
import { useAuthStore } from '../stores/authStore';
import { Header } from './Header';
import { NavItem, Sidebar } from './Sidebar';

export interface PortalShellProps {
  portalLabel: string;
  navItems: NavItem[];
  settingsPath: string;
  notificationsPath: string;
  sidebarTopWidget?: React.ReactNode;
  headerSearchSlot?: React.ReactNode;
  children?: React.ReactNode;
}

export const PortalShell: React.FC<PortalShellProps> = ({
  portalLabel,
  navItems,
  settingsPath,
  notificationsPath,
  sidebarTopWidget,
  headerSearchSlot,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const clearSession = useAuthStore((s) => s.clearSession);
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      clearSession();
      navigate('/login');
    }
  };

  return (
    <div className="h-[100dvh] overflow-hidden flex bg-[#F9F3F3]/40 text-brand-text w-full">
      <Sidebar
        items={navItems}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        portalLabel={portalLabel}
        topWidget={sidebarTopWidget}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-y-auto [scrollbar-gutter:stable]">
        <Header
          onOpenMobileMenu={() => setMobileOpen(true)}
          portalLabel={portalLabel}
          settingsPath={settingsPath}
          notificationsPath={notificationsPath}
          searchSlot={headerSearchSlot}
          onLogout={handleLogout}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto min-w-0">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
};
