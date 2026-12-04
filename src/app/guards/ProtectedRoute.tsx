import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingSkeleton } from '../../shared/components/LoadingSkeleton';
import { useAuthStore } from '../../shared/stores/authStore';

export const ProtectedRoute: React.FC = () => {
  const { user, isInitialized } = useAuthStore();
  const location = useLocation();

  if (!isInitialized) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
