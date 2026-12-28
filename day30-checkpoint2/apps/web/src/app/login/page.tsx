'use client';

import type { AuthTokensResponse } from '@cpt/types';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button, Card, Input, Label } from '@/components/ui/primitives';
import { apiClient } from '@/lib/api-client';
import { loginSchema, type LoginFormValues } from '@/lib/schemas';
import { useAuthStore } from '@/store/auth.store';

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAuthStore((s) => s.setSession);
  const [loading, setLoading] = useState(false);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    try {
      const data = await apiClient.post<AuthTokensResponse>('/auth/login', values);
      setSession(data);
      toast.success(`Welcome back, ${data.user.name}`);
      router.replace('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (email: string, password: string) => {
    setValue('email', email);
    setValue('password', password);
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md space-y-5 p-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">NirmanIQ Progress Tracker</h1>
          <p className="text-sm text-slate-500">
            Sign in to manage projects, towers, and uploads
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              placeholder="pm@nirmaniq.com"
              {...register('email')}
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>
          <div>
            <Label htmlFor="login-password">Password</Label>
            <Input id="login-password" type="password" {...register('password')} />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="space-y-2 border-t border-slate-200 pt-4">
          <p className="text-xs font-medium text-slate-500">Quick-fill seeded RBAC accounts:</p>
          <div className="grid grid-cols-3 gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => quickFill('admin@nirmaniq.com', 'Admin@123')}
            >
              Admin
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => quickFill('pm@nirmaniq.com', 'Manager@123')}
            >
              PM
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => quickFill('se@nirmaniq.com', 'Engineer@123')}
            >
              Site Eng
            </Button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          New Site Engineer?{' '}
          <Link href="/register" className="font-semibold text-blue-600 hover:underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
