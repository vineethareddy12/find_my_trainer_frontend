import React, { useCallback, useEffect, useRef } from 'react';
import { FormField } from './FormField';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  autoResize?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      error,
      helperText,
      name,
      id,
      required,
      rows = 4,
      autoResize = true,
      className = '',
      onChange,
      value,
      ...props
    },
    forwardedRef,
  ) => {
    const fieldId = id || name;
    const innerRef = useRef<HTMLTextAreaElement | null>(null);

    const resizeToFit = useCallback(() => {
      const el = innerRef.current;
      if (!el || !autoResize) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + 2}px`;
    }, [autoResize]);

    useEffect(() => {
      resizeToFit();
    }, [value, resizeToFit]);

    const setRefs = useCallback(
      (node: HTMLTextAreaElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
        if (node) {
          requestAnimationFrame(resizeToFit);
        }
      },
      [forwardedRef, resizeToFit],
    );

    return (
      <FormField label={label} name={fieldId} required={required} error={error} helperText={helperText}>
        <textarea
          ref={setRefs}
          id={fieldId}
          name={name}
          rows={rows}
          value={value}
          required={required}
          onChange={(e) => {
            resizeToFit();
            onChange?.(e);
          }}
          className={`w-full rounded-control border bg-white px-3 py-2.5 text-sm text-brand-text leading-relaxed placeholder:text-brand-placeholder transition-colors focus:outline-none focus:ring-2 focus:ring-brand-secondary/30 focus:border-brand-primary disabled:bg-brand-light ${
            autoResize ? 'overflow-hidden resize-none' : ''
          } ${error ? 'border-[#B91C1C]' : 'border-brand-border'} ${className}`}
          {...props}
        />
      </FormField>
    );
  },
);

Textarea.displayName = 'Textarea';
