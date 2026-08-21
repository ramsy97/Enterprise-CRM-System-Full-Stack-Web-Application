'use client';

import type { QueryClient } from '@tanstack/react-query';
import { api } from './api';

type PrefetchEntry = { queryKey: unknown[]; url: string };

/**
 * First-page data for each route, prefetched on sidebar link hover so the
 * target page renders instantly on arrival. Keys must match the ones used
 * inside each page (default page=1, empty filters).
 */
const ROUTE_PREFETCH: Record<string, PrefetchEntry[]> = {
  '/dashboard': [{ queryKey: ['dashboard'], url: '/dashboard' }],
  '/customers': [
    {
      queryKey: ['customers', 1, '', ''],
      url: '/customers?page=1&limit=15',
    },
  ],
  '/contacts': [
    {
      queryKey: ['contacts', 1, ''],
      url: '/contacts?page=1&limit=15',
    },
    { queryKey: ['customers', 'all'], url: '/customers?limit=100' },
  ],
  '/leads': [
    {
      queryKey: ['leads', 1, '', ''],
      url: '/leads?page=1&limit=15',
    },
  ],
  '/opportunities': [
    { queryKey: ['pipeline'], url: '/opportunities/pipeline' },
    { queryKey: ['customers', 'all'], url: '/customers?limit=100' },
  ],
  '/quotations': [
    {
      queryKey: ['quotations', 1, '', ''],
      url: '/quotations?page=1&limit=15',
    },
  ],
  '/tickets': [
    {
      queryKey: ['tickets', 1, '', ''],
      url: '/tickets?page=1&limit=15',
    },
    { queryKey: ['customers', 'all'], url: '/customers?limit=100' },
  ],
  '/products': [
    {
      queryKey: ['products', 1, ''],
      url: '/products?page=1&limit=15',
    },
  ],
  '/campaigns': [{ queryKey: ['campaigns', 1], url: '/campaigns?page=1&limit=15' }],
  '/activities': [
    {
      queryKey: ['activities', 1, '', ''],
      url: '/activities?page=1&limit=15',
    },
  ],
  '/notifications': [{ queryKey: ['notifications'], url: '/notifications?limit=50' }],
  '/admin/users': [
    {
      queryKey: ['users', 1, ''],
      url: '/users?page=1&limit=15',
    },
    { queryKey: ['roles'], url: '/roles' },
    { queryKey: ['departments'], url: '/departments' },
  ],
  '/admin/roles': [{ queryKey: ['roles'], url: '/roles' }],
  '/admin/audit-logs': [
    {
      queryKey: ['audit-logs', 1, '', ''],
      url: '/audit-logs?page=1&limit=20',
    },
  ],
};

export function prefetchRoute(queryClient: QueryClient, href: string) {
  const entries = ROUTE_PREFETCH[href];
  if (!entries) return;
  for (const entry of entries) {
    void queryClient.prefetchQuery({
      queryKey: entry.queryKey,
      queryFn: async () => (await api.get(entry.url)).data,
      staleTime: 30_000,
    });
  }
}
