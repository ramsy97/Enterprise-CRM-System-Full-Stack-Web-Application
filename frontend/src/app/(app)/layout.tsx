'use client';

import { AuthGate } from '@/components/layout/auth-gate';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
