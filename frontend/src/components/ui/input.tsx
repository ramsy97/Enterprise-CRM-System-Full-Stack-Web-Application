'use client';

import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Icon } from './icon';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, icon, className, id, ...props },
  ref,
) {
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block font-label text-label text-on-surface">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon name={icon} className="text-outline" size={20} />
          </div>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            'block w-full py-2 border rounded-lg text-body-md bg-white text-on-surface placeholder-outline',
            'focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors',
            icon ? 'pl-10 pr-3' : 'px-3',
            error ? 'border-error' : 'border-outline-variant',
            className,
          )}
          {...props}
        />
      </div>
      {error && <p className="text-caption text-error">{error}</p>}
    </div>
  );
});

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, options, className, id, ...props },
  ref,
) {
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block font-label text-label text-on-surface">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={id}
        className={cn(
          'block w-full px-3 py-2 border rounded-lg text-body-md bg-white text-on-surface',
          'focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors',
          error ? 'border-error' : 'border-outline-variant',
          className,
        )}
        {...props}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="text-caption text-error">{error}</p>}
    </div>
  );
});

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, className, id, ...props },
  ref,
) {
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block font-label text-label text-on-surface">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        className={cn(
          'block w-full px-3 py-2 border rounded-lg text-body-md bg-white text-on-surface placeholder-outline',
          'focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-colors',
          error ? 'border-error' : 'border-outline-variant',
          className,
        )}
        {...props}
      />
      {error && <p className="text-caption text-error">{error}</p>}
    </div>
  );
});
