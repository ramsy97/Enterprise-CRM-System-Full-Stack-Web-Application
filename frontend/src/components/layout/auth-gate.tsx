'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import { AppShell } from '@/components/layout/app-shell';
import { Spinner } from '@/components/ui/card';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);

  // zustand-persist rehydrates from localStorage ASYNCHRONOUSLY after mount.
  // We must not decide "logged out" until hydration has finished, otherwise
  // a page refresh kicks the user to /login even with a valid session.
  // Start as NOT hydrated so SSR output matches the first client render.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    if (useAuthStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);

  useEffect(() => {
    if (hydrated && (!user || !refreshToken)) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, user, refreshToken, router, pathname]);

  // Access token may be absent (expired); the api interceptor will
  // silently renew it via the refresh token on the first 401.
  if (!hydrated || !user || !refreshToken) {
    return <Spinner className="min-h-screen" />;
  }

  return <AppShell>{children}</AppShell>;
}
