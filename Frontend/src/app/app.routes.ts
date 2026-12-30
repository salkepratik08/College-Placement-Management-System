import { Routes } from '@angular/router';
import { roles, authGuard, roleGuard, dashboard } from './auth';
export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in | Placement Portal',
    loadComponent: () => import('./login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'Create account | Placement Portal',
    loadComponent: () => import('./registration').then((m) => m.Registration),
  },
  ...roles.map((role) => ({
    path: dashboard(role).slice(1),
    title: role + ' dashboard | Placement Portal',
    canActivate: [authGuard, roleGuard(role)],
    loadComponent:
      role === 'Student'
        ? () => import('./student').then((m) => m.Student)
        : role === 'Company'
          ? () => import('./company').then((m) => m.Company)
          : () => import('./admin').then((m) => m.Admin),
  })),
  { path: '**', redirectTo: 'login' },
];
