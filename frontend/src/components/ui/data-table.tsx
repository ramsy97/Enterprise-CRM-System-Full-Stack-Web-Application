'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Icon } from './icon';

export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  className?: string;
  render: (row: T) => React.ReactNode;
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  sortBy,
  sortOrder,
  onSort,
  onRowClick,
}: {
  columns: Column<T>[];
  data: T[];
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  onSort?: (key: string) => void;
  onRowClick?: (row: T) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-outline-variant bg-surface-container-low/50">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  'px-4 py-2.5 text-left font-label text-label text-on-surface-variant uppercase tracking-wider whitespace-nowrap',
                  col.sortable && 'cursor-pointer select-none hover:text-on-surface',
                  col.className,
                )}
                onClick={col.sortable && onSort ? () => onSort(col.key) : undefined}
              >
                <span className="inline-flex items-center gap-0.5">
                  {col.header}
                  {col.sortable && sortBy === col.key && (
                    <Icon name={sortOrder === 'asc' ? 'arrow_upward' : 'arrow_downward'} size={14} />
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={row.id}
              className={cn(
                'border-b border-outline-variant/60 last:border-0 transition-colors',
                onRowClick && 'cursor-pointer hover:bg-surface-container-low/60',
              )}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((col) => (
                <td key={col.key} className={cn('px-4 py-2.5 text-body-sm text-on-surface', col.className)}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPage: (p: number) => void;
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-outline-variant">
      <p className="text-caption text-on-surface-variant">
        {total} record{total !== 1 ? 's' : ''} · Page {page} of {Math.max(totalPages, 1)}
      </p>
      <div className="flex space-x-1">
        <button
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-low disabled:opacity-40"
        >
          <Icon name="chevron_left" size={16} />
        </button>
        <button
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          className="p-1.5 rounded border border-outline-variant text-on-surface-variant hover:bg-surface-container-low disabled:opacity-40"
        >
          <Icon name="chevron_right" size={16} />
        </button>
      </div>
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search...',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative w-full sm:w-64">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Icon name="search" className={cn(focused ? 'text-primary' : 'text-outline')} size={18} />
      </div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        className="block w-full pl-9 pr-3 py-1.5 border rounded bg-white text-body-sm placeholder-outline focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
      />
    </div>
  );
}
