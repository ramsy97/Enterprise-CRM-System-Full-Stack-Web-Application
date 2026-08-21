'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, getApiError } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setSession(data.accessToken, data.refreshToken, {
        ...data.user,
        role: data.user.role?.name ?? data.user.role,
      });
      router.replace(params.get('next') || '/dashboard');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary text-on-primary mb-3">
            <Icon name="dashboard" filled size={24} />
          </div>
          <h1 className="text-page-title font-semibold text-on-surface">Nexus CRM</h1>
          <p className="text-body-md text-on-surface-variant mt-1">Enterprise Suite Sign In</p>
        </div>

        <div className="bg-white rounded-xl border border-outline-variant p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Input
              id="email"
              label="Email Address"
              icon="mail"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="password"
              label="Password"
              icon="lock"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && (
              <div className="flex items-start gap-2 bg-error/5 border border-error/20 rounded p-3">
                <Icon name="error" size={16} className="text-error mt-0.5" />
                <p className="text-body-sm text-error">{error}</p>
              </div>
            )}
            <Button type="submit" loading={loading} className="w-full">
              Sign In
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-outline-variant">
            <p className="text-caption text-on-surface-variant text-center leading-relaxed">
              Demo accounts: admin@ / salesmanager@ / sales@ / marketing@ / support@ / management@example.com
              <br />
              Password: <span className="font-semibold text-on-surface">Password123!</span>
            </p>
          </div>
        </div>

        <p className="mt-6 text-caption text-outline text-center">
          © 2026 Nexus CRM Enterprise. All rights reserved.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
