import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { appConfig } from './app.config';
import { AuthService } from './auth';

const api = 'http://localhost:8080/api/';
function sessionToken(seconds = 60) {
  return [
    btoa('{}'),
    btoa(JSON.stringify({ exp: Date.now() / 1000 + seconds })),
    crypto.randomUUID(),
  ].join('.');
}
describe('Placement sign-in', () => {
  let http: HttpTestingController;
  let router: Router;
  let auth: AuthService;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    auth = TestBed.inject(AuthService);
  });
  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });
  for (const [role, path] of [
    ['Student', 'students'],
    ['Company', 'companies'],
    ['Admin', 'admins'],
  ] as const) {
    it('signs in a ' + role + ' and protects other roles', async () => {
      const harness = await RouterTestingHarness.create('/admin/dashboard');
      expect(router.url).toBe('/login');
      const page = harness.routeNativeElement!;
      const field = (selector: string) => page.querySelector<HTMLInputElement>(selector)!;
      field('input[value="' + role + '"]').click();
      const password = crypto.randomUUID();
      for (const [selector, value] of [
        ['#email', 'user@example.org'],
        ['#password', password],
      ]) {
        field(selector).value = value;
        field(selector).dispatchEvent(new Event('input', { bubbles: true }));
      }
      harness.detectChanges();
      field('button[type=submit]').click();
      harness.detectChanges();
      expect(field('button[type=submit]').disabled).toBe(true);
      const req = http.expectOne(api + path + '/login');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ email: 'user@example.org', password });
      expect(req.request.headers.has('Authorization')).toBe(false);
      req.flush({ message: 'ok', role: role.toUpperCase(), token: sessionToken() });
      await harness.fixture.whenStable();
      const target = '/' + role.toLowerCase() + '/dashboard';
      expect(router.url).toBe(target);
      {
        for (const url of role === 'Admin'
          ? ['students', 'companies', 'jobs', 'applications']
          : role === 'Student'
            ? ['jobs', 'applications/student']
            : ['jobs/company', 'applications/company']) {
          const request = http.expectOne(api + url);
          expect(request.request.headers.has('Authorization')).toBe(true);
          request.flush([]);
        }
      }
      await harness.navigateByUrl(role === 'Admin' ? '/student/dashboard' : '/admin/dashboard');
      expect(router.url).toBe(target);
      auth.logout();
      await harness.fixture.whenStable();
      expect(router.url).toBe('/login');
      expect(auth.accessToken()).toBeUndefined();
    });
  }
  for (const role of ['Student', 'Company'] as const) {
    it('displays only the current ' + role + ' name across login, logout and 401', async () => {
      const harness = await RouterTestingHarness.create('/login');
      const student = role === 'Student';
      const login = api + (student ? 'students' : 'companies') + '/login';
      const lists = student
        ? ['jobs', 'applications/student']
        : ['jobs/company', 'applications/company'];
      const first = crypto.randomUUID();
      for (const displayName of [first, undefined, '   ', crypto.randomUUID()]) {
        auth
          .login(role, {
            email: crypto.randomUUID() + '@example.org',
            password: crypto.randomUUID(),
          })
          .subscribe();
        http.expectOne(login).flush({
          message: 'Login successful',
          role: role.toUpperCase(),
          token: sessionToken(),
          ...(displayName === undefined ? {} : { displayName: ' ' + displayName + ' ' }),
        });
        await harness.navigateByUrl('/' + role.toLowerCase() + '/dashboard');
        harness.detectChanges();
        const shown = harness.routeNativeElement?.querySelector('header bdi')?.textContent;
        expect(shown).toBe(displayName?.trim() || role);
        if (displayName !== first) expect(shown).not.toBe(first);
        const jobs = http.expectOne(api + lists[0]);
        http.expectOne(api + lists[1]).flush([]);
        if (displayName && displayName.trim() && displayName !== first) {
          jobs.flush(null, { status: 401, statusText: 'Unauthorized' });
        } else {
          jobs.flush([]);
          harness.routeNativeElement!.querySelector<HTMLButtonElement>('.logout')!.click();
        }
        await harness.fixture.whenStable();
        expect(router.url).toBe('/login');
        expect(auth.displayName()).toBeUndefined();
      }
    });
  }
  it('stops short passwords before sign-in', async () => {
    const harness = await RouterTestingHarness.create('/login');
    const page = harness.routeNativeElement!;
    for (const input of page.querySelectorAll<HTMLInputElement>('.field input')) {
      input.value = input.id === 'email' ? 'login@example.org' : crypto.randomUUID().slice(0, 7);
      input.dispatchEvent(new Event('input'));
    }
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    harness.detectChanges();
    expect(page.textContent).toContain('at least 8 characters');
    http.expectNone((req) => req.method === 'POST');
  });
  it('validates fields, reveals the password and handles rejected credentials', async () => {
    const harness = await RouterTestingHarness.create('/login');
    const page = harness.routeNativeElement!;
    const submit = page.querySelector<HTMLButtonElement>('button[type=submit]')!;
    submit.click();
    harness.detectChanges();
    expect(page.textContent).toContain('Enter a valid email');
    page.querySelector<HTMLButtonElement>('button[type=button]')!.click();
    harness.detectChanges();
    expect(page.querySelector<HTMLInputElement>('#password')!.type).toBe('text');
    for (const input of page.querySelectorAll<HTMLInputElement>('.field input')) {
      input.value = input.id === 'email' ? 'user@example.org' : crypto.randomUUID();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    submit.click();
    http.expectOne(api + 'students/login').flush(null, { status: 401, statusText: 'Unauthorized' });
    harness.detectChanges();
    expect(page.textContent).toContain('Sign-in failed');
    expect(submit.disabled).toBe(false);
  });
  it('restricts bearer headers and expires the session', () => {
    vi.useFakeTimers();
    const token = sessionToken(1);
    auth.login('Student', { email: 'user@example.org', password: crypto.randomUUID() }).subscribe();
    http
      .expectOne(api + 'students/login')
      .flush({ token, role: 'Student', message: 'ok', displayName: crypto.randomUUID() });
    for (const url of [
      api,
      'https://example.org/api/',
      'http://localhost:8080/',
      api + 'admins/login',
    ]) {
      TestBed.inject(HttpClient).get(url).subscribe();
      expect(http.expectOne(url).request.headers.get('Authorization')).toBe(
        url === api ? 'Bearer ' + token : null,
      );
    }
    expect(auth.displayName()).toBeTruthy();
    vi.advanceTimersByTime(1001);
    expect(auth.displayName()).toBeUndefined();
    expect(auth.role()).toBeUndefined();
  });
});

describe('Invalid login responses', () => {
  for (const role of ['Admin', 'Student']) {
    it('rejects ' + (role === 'Admin' ? 'a mismatched role' : 'an expired token'), () => {
      TestBed.configureTestingModule({
        providers: [...appConfig.providers, provideHttpClientTesting()],
      });
      const auth = TestBed.inject(AuthService);
      const rejected = vi.fn();
      auth
        .login('Student', { email: 'user@example.org', password: crypto.randomUUID() })
        .subscribe({ error: rejected });
      TestBed.inject(HttpTestingController)
        .expectOne(api + 'students/login')
        .flush({
          role,
          token: sessionToken(role === 'Student' ? -10 : 60),
          message: 'ok',
        });
      expect(rejected).toHaveBeenCalledOnce();
      expect(auth.accessToken()).toBeUndefined();
    });
  }
});
