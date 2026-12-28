'use client';

import { toast } from 'sonner';

import { useAuthStore } from '@/store/auth.store';

export class ApiError extends Error {
  constructor(
    public readonly status: number,

    message: string,

    public readonly details?: unknown,
  ) {
    super(message);

    this.name = 'ApiError';
  }
}

export class ApiClient {
  private readonly baseUrl: string;

  private refreshPromise: Promise<string | null> | null = null;

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';
  }

  private redirectToLogin(): void {
    useAuthStore.getState().logout();

    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.replace(new URL('/login', window.location.origin).toString());
    }
  }

  private async tryRefreshAccessToken(): Promise<string | null> {
    if (this.refreshPromise) return this.refreshPromise;

    this.refreshPromise = (async () => {
      try {
        const { refreshToken, setTokens } = useAuthStore.getState();

        if (!refreshToken) return null;

        const res = await fetch(`${this.baseUrl}/auth/refresh`, {
          method: 'POST',

          headers: { 'Content-Type': 'application/json' },

          body: JSON.stringify({ refreshToken }),
        });

        if (!res.ok) return null;

        const data = (await res.json()) as {
          accessToken: string;

          refreshToken?: string;
        };

        setTokens(data.accessToken, data.refreshToken);

        return data.accessToken;
      } catch {
        return null;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  private async request<T>(
    path: string,

    options: RequestInit = {},

    isRetry = false,
  ): Promise<T> {
    const token = useAuthStore.getState().accessToken;

    const headers = new Headers(options.headers);

    if (!headers.has('Content-Type') && options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    let response: Response;

    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...options,

        headers,
      });
    } catch {
      toast.error('Network error: Unable to reach NirmanIQ API server.');

      throw new ApiError(0, 'Network connection failed');
    }

    // Exercise 1 & 4: Handle 451 (refresh token first; redirect to /login if invalid)

    if (response.status === 451) {
      if (!isRetry) {
        const refreshedToken = await this.tryRefreshAccessToken();

        if (refreshedToken) {
          toast.info('Session token refreshed automatically.');

          return this.request<T>(path, options, true);
        }
      }

      this.redirectToLogin();

      throw new ApiError(451, 'Session expired. Redirecting to login...');
    }

    if (response.status === 429) {
      const message = 'Too many requests. Please wait a minute and try again.';
      toast.error(message);
      throw new ApiError(429, message);
    }

    // Exercise 1: Handle 500+ Server Errors via Sonner toast

    if (response.status >= 500) {
      const errBody = await response.json().catch(() => ({}));

      const msg = errBody?.message ?? `Server error (${response.status}). Please try again.`;

      toast.error(`Server Error (${response.status}): ${msg}`);

      throw new ApiError(response.status, msg, errBody);
    }

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));

      const msg = Array.isArray(errBody?.message)
        ? errBody.message.join(', ')
        : (errBody?.message ?? `Request failed (${response.status})`);

      throw new ApiError(response.status, msg, errBody);
    }

    if (response.status === 204) return undefined as T;

    return response.json() as Promise<T>;
  }

  get<T>(path: string, init?: RequestInit): Promise<T> {
    return this.request<T>(path, { ...init, method: 'GET' });
  }

  post<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
    return this.request<T>(path, {
      ...init,

      method: 'POST',

      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  patch<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
    return this.request<T>(path, {
      ...init,

      method: 'PATCH',

      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  delete<T>(path: string, init?: RequestInit): Promise<T> {
    return this.request<T>(path, { ...init, method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
