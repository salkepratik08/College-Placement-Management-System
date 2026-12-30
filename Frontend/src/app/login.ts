import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { form, FormField, required, email, minLength } from '@angular/forms/signals';
import { finalize } from 'rxjs';
import { AuthService, Role, roles, dashboard } from './auth';
import { Campus } from './campus';

@Component({
  imports: [FormField, Campus, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  protected readonly roles = roles;
  private readonly fromRegistration = this.router.currentNavigation()?.extras.info;
  protected readonly registered =
    this.fromRegistration === 'Company' || this.fromRegistration === 'Student';
  protected readonly role = signal<Role>(
    this.fromRegistration === 'Company' ? 'Company' : 'Student',
  );
  protected readonly visible = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly model = signal({ email: '', password: '' });
  protected readonly fields = form(this.model, (p) => {
    required(p.email);
    email(p.email);
    required(p.password);
    minLength(p.password, 8);
  });
  protected submit(event: Event, mail: HTMLInputElement, password: HTMLInputElement) {
    event.preventDefault();
    if (this.loading()) return;
    this.error.set('');
    if (this.fields().invalid()) {
      this.fields.email().markAsTouched();
      this.fields.password().markAsTouched();
      (this.fields.email().invalid() ? mail : password).focus();
      return;
    }
    this.loading.set(true);
    this.auth
      .login(this.role(), { ...this.model(), email: this.model().email.trim().toLowerCase() })
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (role) => void this.router.navigateByUrl(dashboard(role), { replaceUrl: true }),
        error: (err: unknown) => {
          if (!(err instanceof HttpErrorResponse))
            this.error.set('Invalid session or role. Please sign in again.');
          else if (!err.status)
            this.error.set(
              'Cannot reach the placement server. Check your connection and try again.',
            );
          else if ([400, 401, 403].includes(err.status))
            this.error.set('Sign-in failed. Check your role, email and password.');
          else this.error.set('Unable to sign in right now. Please try again later.');
        },
      });
  }
}
