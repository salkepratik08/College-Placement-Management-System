import { computed, inject, Service, signal } from '@angular/core';
import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';

export const roles = ['Student', 'Company', 'Admin'] as const;
export type Role = (typeof roles)[number];
const origin = 'http://localhost:8080';
const paths: Record<Role, string> = {
  Student: '/api/students/login',
  Company: '/api/companies/login',
  Admin: '/api/admins/login',
};
interface Credentials {
  email: string;
  password: string;
}
interface LoginResponse {
  displayName?: string | null;
  message: string;
  token: string;
  role: string;
}
interface Session {
  displayName?: string;
  role: Role;
  token: string;
  expires: number;
}

export function dashboard(role: Role) {
  return '/' + role.toLowerCase() + '/dashboard';
}

// Only read the expiry for local session management. Spring Security validates the JWT.
function expiry(token: string) {
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !part)) throw new Error();
  const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const claims: unknown = JSON.parse(atob(payload));
  if (!claims || typeof claims !== 'object' || !('exp' in claims) || typeof claims.exp !== 'number')
    throw new Error();
  return claims.exp * 1000;
}

@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(null);
  readonly role = computed(() => this.session()?.role);
  readonly displayName = computed(() => this.session()?.displayName);
  private timer?: ReturnType<typeof setTimeout>;

  login(role: Role, credentials: Credentials) {
    return this.http.post<LoginResponse>(origin + paths[role], credentials).pipe(
      map((response) => {
        const returned = response.role
          .trim()
          .toUpperCase()
          .replace(/^ROLE_/, '');
        const expires = expiry(response.token);
        if (returned !== role.toUpperCase() || !Number.isFinite(expires) || expires <= Date.now())
          throw new Error();
        const displayName =
          typeof response.displayName === 'string'
            ? response.displayName.trim() || undefined
            : undefined;
        this.session.set({ role, token: response.token, expires, displayName });
        clearTimeout(this.timer);
        this.scheduleExpiry();
        return role;
      }),
    );
  }
  private scheduleExpiry() {
    const current = this.session();
    if (!current) return;
    const delay = current.expires - Date.now();
    if (delay <= 0) {
      this.logout();
      return;
    }
    this.timer = setTimeout(() => this.scheduleExpiry(), Math.min(delay, 2147483647));
  }
  accessToken() {
    const current = this.session();
    if (current && current.expires <= Date.now()) {
      this.logout();
      return;
    }
    return current?.token;
  }
  logout() {
    clearTimeout(this.timer);
    this.session.set(null);
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}

export const jwtInterceptor: HttpInterceptorFn = (request, next) => {
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return next(request);
  }
  if (
    url.origin !== origin ||
    !url.pathname.startsWith('/api/') ||
    Object.values(paths).includes(url.pathname) ||
    ['/api/students/register', '/api/companies/register'].includes(url.pathname) ||
    request.headers.has('Authorization')
  )
    return next(request);
  const token = inject(AuthService).accessToken();
  return next(
    token ? request.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : request,
  );
};
export const authGuard: CanActivateFn = () =>
  !!inject(AuthService).accessToken() || inject(Router).parseUrl('/login');
export function roleGuard(expected: Role): CanActivateFn {
  return () => {
    const role = inject(AuthService).role();
    return role === expected || inject(Router).parseUrl(role ? dashboard(role) : '/login');
  };
}
