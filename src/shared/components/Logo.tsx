import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  to?: string;
  compact?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ to = '/', compact = false, className = '' }) => {
  const content = (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/logo.png"
        alt="Find My Trainer"
        className={compact ? 'h-9 w-auto object-contain rounded bg-white p-0.5' : 'h-10 sm:h-11 w-auto object-contain'}
      />
    </span>
  );

  if (!to) return content;

  return (
    <Link to={to} className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary rounded-lg">
      {content}
    </Link>
  );
};
