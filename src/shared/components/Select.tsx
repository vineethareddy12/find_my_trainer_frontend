import React from 'react';
import { FormField } from './FormField';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, helperText, options, placeholder, name, id, required, className = '', ...props }, ref) => {
    const fieldId = id || name;
    return (
      <FormField label={label} name={fieldId} required={required} error={error} helperText={helperText}>
        <select
          ref={ref}
          id={fieldId}
          name={name}
          required={required}
          className={`w-full min-h-[44px] rounded-control border bg-white px-3 py-2 text-sm text-brand-text transition-colors focus:outline-none focus:ring-2 focus:ring-brand-secondary/30 focus:border-brand-primary disabled:bg-brand-light ${
            error ? 'border-[#B91C1C]' : 'border-brand-border'
          } ${className}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </FormField>
    );
  },
);

Select.displayName = 'Select';
