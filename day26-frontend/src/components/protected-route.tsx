'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth.store';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    accessToken,
    user,
    hasHydrated,
    logout,
    setAccessTokenForTest,
  } = useAuthStore();

  useEffect(() => {
    if (hasHydrated && !accessToken) {
      router.replace('/login');
    }
  }, [hasHydrated, accessToken, router]);

  if (!hasHydrated || !accessToken) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Verifying session...
      </div>
    );
  }

  const handleSimulate451Refresh = async () => {
    // 1. Corrupt accessToken to EXPIRED_TOKEN -> backend responds 451
    // 2. ApiClient catches 451, refreshes via /auth/refresh & retries seamlessly!
    setAccessTokenForTest('EXPIRED_TOKEN');
    await apiClient.get('/dashboard/stats');
  };

  const handleSimulate500Toast = async () => {
    // Hits /projects/simulate-500 -> ApiClient catches 500 and triggers Sonner error toast
    await apiClient.get('/projects/simulate-500').catch(() => {});
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold tracking-tight text-blue-600">
              NirmanIQ
            </span>
            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link
                href="/dashboard"
                className={
                  pathname === '/dashboard'
                    ? 'text-blue-600'
                    : 'text-slate-600 hover:text-slate-900'
                }
              >
                Dashboard
              </Link>
              <Link
                href="/projects"
                className={
                  pathname.startsWith('/projects')
                    ? 'text-blue-600'
                    : 'text-slate-600 hover:text-slate-900'
                }
              >
                Projects
              </Link>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleSimulate451Refresh}
              className="rounded border border-amber-300 bg-amber-50 px-2.5 py-1.5 font-medium text-amber-800 hover:bg-amber-100"
            >
              Test 451 Refresh
            </button>
            <button
              type="button"
              onClick={handleSimulate500Toast}
              className="rounded border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-medium text-rose-700 hover:bg-rose-100"
            >
              Test 500 Toast
            </button>
            <span className="px-2 text-slate-600">
              {user?.name} ({user?.role})
            </span>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/login');
              }}
              className="rounded bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-700"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}