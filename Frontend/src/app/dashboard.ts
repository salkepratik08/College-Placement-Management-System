import { Component, inject } from '@angular/core';
import { AuthService } from './auth';
@Component({
  template: `<main>
    <p>Placement Portal</p>
    <h1 tabindex="-1">{{ auth.role() }} dashboard</h1>
    <p>You’re signed in. Dashboard features are coming soon.</p>
    <button (click)="auth.logout()">Sign out</button>
  </main>`,
  styles:
    'main{max-width:48rem;margin:auto;padding:10vh 6%}button{padding:1rem 2rem;border:0;border-radius:10px;background:#102e57;color:white}',
})
export class Dashboard {
  protected readonly auth = inject(AuthService);
}
