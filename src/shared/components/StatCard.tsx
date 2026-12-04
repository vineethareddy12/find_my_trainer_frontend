import React from 'react';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  className = '',
}) => {
  return (
    <div
      className={`rounded-card border border-brand-border bg-white p-4 sm:p-5 flex items-start justify-between gap-3 min-w-0 ${className}`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-muted truncate">
          {title}
        </p>
        <p className="mt-1.5 text-2xl font-bold text-brand-text tabular-nums">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-brand-muted">{subtitle}</p>}
      </div>
      {icon && (
        <div className="h-10 w-10 rounded-lg bg-brand-light text-brand-primary flex items-center justify-center shrink-0 border border-brand-border">
          {icon}
        </div>
      )}
    </div>
  );
};
