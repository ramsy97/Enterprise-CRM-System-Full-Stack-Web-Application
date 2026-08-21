'use client';

import { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Icon } from './icon';

export function Modal({
  open,
  onClose,
  title,
  children,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-inverse-surface/40" onClick={onClose} />
      <div
        className={cn(
          'relative bg-white rounded-xl shadow-lg w-full max-h-[90vh] flex flex-col',
          size === 'sm' && 'max-w-md',
          size === 'md' && 'max-w-2xl',
          size === 'lg' && 'max-w-4xl',
        )}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant">
          <h3 className="text-section-header font-semibold text-on-surface">{title}</h3>
          <button onClick={onClose} className="p-1 rounded text-on-surface-variant hover:bg-surface-container-low">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-4">{children}</div>
      </div>
    </div>
  );
}
