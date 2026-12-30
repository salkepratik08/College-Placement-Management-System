import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { appConfig } from './app.config';
import { AuthService } from './auth';

const api = 'http://localhost:8080/api/';
async function setup() {
  TestBed.configureTestingModule({
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  const http = TestBed.inject(HttpTestingController);
  const auth = TestBed.inject(AuthService);
  const router = TestBed.inject(Router);
  const harness = await RouterTestingHarness.create('/register');
  const page = harness.routeNativeElement!;
  const field = (selector: string) => page.querySelector<HTMLInputElement>(selector)!;
  const fill = (id: string, value: string) => {
    field('#' + id).value = value;
    field('#' + id).dispatchEvent(new Event('input', { bubbles: true }));
    harness.detectChanges();
  };
  const password = crypto.randomUUID();
  function complete() {
    fill('name', '  Example  ');
    fill('email', 'person@example.org');
    fill('password', password);
    fill('confirmation', password);
  }
  function submit() {
    field('button[type=submit]').click();
    harness.detectChanges();
  }
  return { http, auth, router, harness, page, field, fill, password, complete, submit };
}
describe('Public registration', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.inject(HttpTestingController).verify();
  });
  for (const [role, path, key] of [
    ['Student', 'students', 'name'],
    ['Company', 'companies', 'companyName'],
  ] as const) {
    it('posts only the ' + role + ' contract once and returns to sign in', async () => {
      const { auth, http, router, harness, field, password, complete, submit } = await setup();
      field('input[value="' + role + '"]').click();
      harness.detectChanges();
      const spy = vi.spyOn(auth, 'accessToken').mockReturnValue(crypto.randomUUID());
      complete();
      submit();
      submit();
      expect(field('button[type=submit]').disabled).toBe(true);
      const req = http.expectOne({ method: 'POST', url: api + path + '/register' });
      expect(req.request.headers.has('Authorization')).toBe(false);
      expect(Object.keys(req.request.body).sort()).toEqual([key, 'email', 'password'].sort());
      expect(req.request.body[key]).toBe('Example');
      expect(req.request.body.email).toBe('person@example.org');
      expect(req.request.body.password === password).toBe(true);
      spy.mockRestore();
      req.flush('Created', { status: 201, statusText: 'Created' });
      await harness.fixture.whenStable();
      harness.detectChanges();
      expect(router.url).toBe('/login');
      expect(harness.routeNativeElement?.textContent).toContain('Account created successfully');
      expect(
        harness.routeNativeElement?.querySelector<HTMLInputElement>('input:checked')?.value,
      ).toBe(role);
      expect(auth.accessToken()).toBeUndefined();
    });
  }
  it('requires eight characters and enforces the BCrypt byte limit', async () => {
    const { complete, fill, submit, page } = await setup();
    for (const invalid of [crypto.randomUUID().slice(0, 7), '界'.repeat(25)]) {
      complete();
      fill('password', invalid);
      fill('confirmation', invalid);
      submit();
      expect(page.textContent).toContain('at least 8 characters');
    }
  });
  it('rejects blanks, invalid email and mismatches and supports visibility controls', async () => {
    const { page, field, fill, submit, harness } = await setup();
    submit();
    expect(page.textContent).toContain('Enter your full name');
    fill('name', '   ');
    fill('email', 'invalid');
    fill('password', crypto.randomUUID());
    fill('confirmation', crypto.randomUUID());
    submit();
    expect(page.textContent).toContain('Enter your full name');
    expect(page.textContent).toContain('Enter a valid email');
    expect(page.textContent).toContain('Passwords must match');
    field('button[type=button]').click();
    harness.detectChanges();
    expect(field('#password').type).toBe('text');
    expect(field('#confirmation').type).toBe('password');
  });
  it('exposes no Admin registration and clears credentials on role change', async () => {
    const { harness, page, complete, field } = await setup();
    expect(
      Array.from(page.querySelectorAll<HTMLInputElement>('input[type=radio]'), (e) => e.value),
    ).toEqual(['Student', 'Company']);
    complete();
    field('input[value=Company]').click();
    harness.detectChanges();
    expect(field('#password').value).toBe('');
    await harness.navigateByUrl('/register?role=Admin');
    expect(page.querySelector('input[value=Admin]')).toBeNull();
  });
  for (const [status, message, expected] of [
    [409, 'Conflict', 'already be registered'],
    [400, 'Email already exists', 'already be registered'],
    [400, 'Invalid', 'did not accept'],
    [503, 'Unavailable', 'temporarily unavailable'],
    [500, 'Error', 'Could not create'],
    [0, '', 'Cannot reach'],
  ] as const) {
    it('handles ' + status + ' ' + message + ' without exposing response details', async () => {
      const { http, complete, field, submit, harness, page } = await setup();
      complete();
      submit();
      const req = http.expectOne(api + 'students/register');
      const hidden = crypto.randomUUID();
      if (status) req.flush(message + hidden, { status, statusText: 'Error' });
      else req.error(new ProgressEvent('error'));
      harness.detectChanges();
      expect(page.textContent).toContain(expected);
      expect(page.textContent?.includes(hidden)).toBe(false);
      expect(field('#email').value).toBe('person@example.org');
      expect(field('button[type=submit]').disabled).toBe(false);
    });
  }
});
