import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  email,
  form,
  FormField,
  pattern,
  required,
  minLength,
  maxLength,
  validate,
} from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Campus } from './campus';

const roles = ['Student', 'Company'] as const;
type RegistrationRole = (typeof roles)[number];
const urls = {
  Student: 'http://localhost:8080/api/students/register',
  Company: 'http://localhost:8080/api/companies/register',
};
const empty = { name: '', email: '', password: '', confirmation: '' };

function registrationError(err: unknown) {
  if (err instanceof HttpErrorResponse) {
    if (!err.status)
      return 'Cannot reach the placement server. Check your connection and try again.';
    if (
      err.status === 409 ||
      ([400, 422].includes(err.status) &&
        /already (registered|exists|in use|taken)|duplicate|email.*exists/i.test(
          typeof err.error === 'string' ? err.error : '',
        ))
    ) {
      return 'This email may already be registered. Try signing in or use another email.';
    }
    if (err.status === 400 || err.status === 422)
      return 'Check your name, email and password. The server did not accept these details.';
    if ([502, 503, 504].includes(err.status))
      return 'Registration is temporarily unavailable. Please try again later.';
  }
  return 'Could not create your account. Please try again later.';
}

@Component({
  imports: [Campus, FormField, RouterLink],
  templateUrl: './registration.html',
  styleUrls: ['./login.css', './registration.css'],
})
export class Registration {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  protected readonly roles = roles;
  protected readonly role = signal<RegistrationRole>(
    inject(ActivatedRoute).snapshot.queryParamMap.get('role') === 'Company' ? 'Company' : 'Student',
  );
  protected readonly nameLabel = computed(() =>
    this.role() === 'Student' ? 'Full name' : 'Company name',
  );
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly passwords = ['password', 'confirmation'] as const;
  protected readonly visible = { password: signal(false), confirmation: signal(false) };
  private readonly model = signal({ ...empty });
  protected readonly fields = form(this.model, (p) => {
    required(p.name);
    maxLength(p.name, 255);
    pattern(p.name, /\S/);
    required(p.email);
    email(p.email);
    pattern(p.email, /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/);
    required(p.password);
    minLength(p.password, 8);
    validate(p.password, ({ value }) =>
      new TextEncoder().encode(value()).length > 72 ? { kind: 'tooLong' } : null,
    );
    pattern(p.password, /\S/);
    required(p.confirmation);
    validate(p.confirmation, ({ value, valueOf }) =>
      value() === valueOf(p.password) ? null : { kind: 'mismatch' },
    );
  });
  protected choose(role: RegistrationRole) {
    if (this.loading() || role === this.role()) return;
    this.role.set(role);
    this.model.set({ ...empty });
    this.fields().reset();
    this.error.set('');
    this.visible.password.set(false);
    this.visible.confirmation.set(false);
  }
  protected submit(event: Event) {
    event.preventDefault();
    if (this.loading()) return;
    this.error.set('');
    if (this.fields().invalid()) {
      const keys = ['name', 'email', ...this.passwords] as const;
      for (const key of keys) this.fields[key]().markAsTouched();
      const first = keys.find((k) => this.fields[k]().invalid());
      if (first && event.target instanceof HTMLFormElement)
        event.target.querySelector<HTMLElement>('#' + first)?.focus();
      return;
    }
    const role = this.role();
    const { name, email, password } = this.model();
    const body =
      role === 'Student'
        ? { name: name.trim(), email: email.trim().toLowerCase(), password }
        : { companyName: name.trim(), email: email.trim().toLowerCase(), password };
    this.loading.set(true);
    this.http
      .post(urls[role], body, { responseType: 'text' })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.model.set({ ...empty });
          void this.router.navigateByUrl('/login', { replaceUrl: true, info: role });
        },
        error: (err: unknown) => this.error.set(registrationError(err)),
      });
  }
}
