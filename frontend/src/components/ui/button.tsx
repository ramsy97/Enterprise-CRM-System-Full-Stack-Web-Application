'use client';

import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
import { Icon } from './icon';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: string;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-container shadow-sm focus:ring-primary',
  secondary:
    'bg-white text-on-surface-variant border border-outline-variant hover:bg-surface-container-low focus:ring-primary',
  ghost: 'text-on-surface-variant hover:bg-surface-container-low focus:ring-primary',
  danger: 'bg-error text-white hover:bg-error/90 focus:ring-error',
};

const sizes: Record<Size, string> = {
  sm: 'px-2.5 py-1.5 text-label',
  md: 'px-4 py-2 text-label',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon, loading, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center space-x-1.5 rounded font-label transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon && <Icon name={icon} size={16} />
      )}
      {children}
    </button>
  );
});
