import React from 'react';
import { usePermission } from '../../shared/hooks/usePermission';

interface PermissionGuardProps {
  permission: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({
  permission,
  children,
  fallback = null,
}) => {
  const allowed = usePermission(permission);
  return allowed ? <>{children}</> : <>{fallback}</>;
};
