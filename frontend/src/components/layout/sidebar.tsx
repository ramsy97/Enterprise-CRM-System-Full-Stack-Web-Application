'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/auth-store';
import { prefetchRoute } from '@/lib/prefetch';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: string;
  permission?: string;
}

const NAV_SECTIONS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: 'Overview',
    items: [{ href: '/dashboard', label: 'Dashboard', icon: 'dashboard' }],
  },
  {
    title: 'Sales',
    items: [
      { href: '/leads', label: 'Leads', icon: 'person_search', permission: 'leads:view' },
      { href: '/opportunities', label: 'Opportunities', icon: 'trending_up', permission: 'opportunities:view' },
      { href: '/quotations', label: 'Quotations', icon: 'request_quote', permission: 'quotations:view' },
      { href: '/customers', label: 'Customers', icon: 'business', permission: 'customers:view' },
      { href: '/contacts', label: 'Contacts', icon: 'contacts', permission: 'contacts:view' },
      { href: '/activities', label: 'Activities', icon: 'event_note', permission: 'activities:view' },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { href: '/campaigns', label: 'Campaigns', icon: 'campaign', permission: 'campaigns:view' },
      { href: '/products', label: 'Products', icon: 'inventory_2', permission: 'products:view' },
    ],
  },
  {
    title: 'Service',
    items: [{ href: '/tickets', label: 'Tickets', icon: 'support_agent', permission: 'tickets:view' }],
  },
  {
    title: 'Insights',
    items: [{ href: '/reports', label: 'Reports', icon: 'analytics', permission: 'reports:view' }],
  },
  {
    title: 'Administration',
    items: [
      { href: '/admin/users', label: 'Users', icon: 'manage_accounts', permission: 'users:view' },
      { href: '/admin/roles', label: 'Roles & Access', icon: 'admin_panel_settings', permission: 'roles:view' },
      { href: '/admin/audit-logs', label: 'Audit Logs', icon: 'history', permission: 'audit-logs:view' },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const can = useAuthStore((s) => s.can);
  const queryClient = useQueryClient();

  return (
    <aside className="bg-white border-r border-outline-variant h-screen sticky left-0 top-0 w-sidebar-expanded hidden md:flex flex-col py-4 z-50">
      <Link href="/dashboard" className="px-6 mb-6 flex items-center space-x-3">
        <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-on-primary">
          <Icon name="dataset" size={20} filled />
        </div>
        <div>
          <h1 className="font-bold text-primary leading-none text-xl">Nexus CRM</h1>
          <p className="text-caption text-on-surface-variant">Enterprise Suite</p>
        </div>
      </Link>

      <nav className="flex-1 px-4 space-y-4 overflow-y-auto">
        {NAV_SECTIONS.map((section) => {
          const visible = section.items.filter((i) => !i.permission || can(i.permission));
          if (visible.length === 0) return null;
          return (
            <div key={section.title}>
              <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-widest text-outline">
                {section.title}
              </p>
              <div className="space-y-0.5">
                {visible.map((item) => {
                  const active =
                    pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onMouseEnter={() => prefetchRoute(queryClient, item.href)}
                      className={cn(
                        'flex items-center space-x-3 px-3 py-2 rounded transition-all duration-200',
                        active
                          ? 'text-primary font-semibold bg-primary/5 border-r-2 border-primary'
                          : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
                      )}
                    >
                      <Icon name={item.icon} size={20} />
                      <span className="text-label">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="px-4 mt-4 pt-3 border-t border-outline-variant">
        <Link
          href="/notifications"
          onMouseEnter={() => prefetchRoute(queryClient, '/notifications')}
          className={cn(
            'flex items-center space-x-3 px-3 py-2 rounded transition-colors',
            pathname === '/notifications'
              ? 'text-primary bg-primary/5'
              : 'text-on-surface-variant hover:bg-surface-container-high',
          )}
        >
          <Icon name="notifications" size={20} />
          <span className="text-label">Notifications</span>
        </Link>
      </div>
    </aside>
  );
}
