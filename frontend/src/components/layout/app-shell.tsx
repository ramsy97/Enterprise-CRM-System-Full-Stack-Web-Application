'use client';

import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 bg-background">
        <Topbar />
        <div className="p-6 max-w-[1600px] mx-auto w-full">{children}</div>
      </main>
    </div>
  );
}
