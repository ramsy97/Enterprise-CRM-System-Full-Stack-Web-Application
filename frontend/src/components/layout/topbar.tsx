'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { Icon } from '@/components/ui/icon';
import { initials } from '@/lib/utils';

interface Notification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export function Topbar() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { data: notifData } = useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: async () => (await api.get('/notifications?limit=1&isRead=false')).data,
    refetchInterval: 60_000,
  });
  const unreadCount = notifData?.meta?.total ?? 0;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="bg-white border-b border-outline-variant sticky top-0 flex justify-between items-center w-full px-6 h-16 z-40">
      <div className="hidden md:flex items-center text-sm text-on-surface-variant">
        <span className="font-label">Nexus CRM</span>
      </div>

      <div className="flex-1 max-w-md mx-8 hidden lg:block">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon name="search" className="text-outline" size={20} />
          </div>
          <input
            onFocus={() => router.push('/dashboard')}
            className="block w-full pl-10 pr-3 py-1.5 border border-transparent rounded bg-surface-container-low text-body-sm placeholder-outline focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary transition-all"
            placeholder="Search accounts, leads, or records (Ctrl+K)"
            type="text"
            readOnly
          />
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <button
          onClick={() => router.push('/notifications')}
          className="p-1.5 text-on-surface-variant hover:bg-surface-container-low rounded transition-colors relative"
        >
          <Icon name="notifications" size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-error ring-2 ring-white" />
          )}
        </button>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="h-8 w-8 rounded-full bg-primary text-on-primary text-caption font-semibold flex items-center justify-center border border-outline-variant"
          >
            {initials(user?.firstName, user?.lastName)}
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg border border-outline-variant shadow-sm py-1 z-50">
              <div className="px-4 py-2 border-b border-outline-variant">
                <p className="text-body-sm font-medium text-on-surface">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-caption text-on-surface-variant">{user?.email}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-primary mt-0.5">
                  {(user?.role ?? '').replace(/_/g, ' ')}
                </p>
              </div>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  router.push('/notifications');
                }}
                className="w-full text-left px-4 py-2 text-body-sm text-on-surface-variant hover:bg-surface-container-low flex items-center gap-2"
              >
                <Icon name="notifications" size={16} /> Notifications
              </button>
              <button
                onClick={() => {
                  logout();
                  router.replace('/login');
                }}
                className="w-full text-left px-4 py-2 text-body-sm text-error hover:bg-error/5 flex items-center gap-2"
              >
                <Icon name="logout" size={16} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
