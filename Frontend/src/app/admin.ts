import { Component, inject, signal } from '@angular/core';
import { AuthService } from './auth';
import { AdminData, kinds } from './admin-data';
import { AdminRecords } from './admin-records';
import { AdminAnalytics } from './admin-analytics';

@Component({
  providers: [AdminData],
  imports: [AdminAnalytics, AdminRecords],
  templateUrl: './admin.html',
  styleUrls: ['./company.css', './admin.css'],
})
export class Admin {
  protected readonly data = inject(AdminData);
  protected readonly auth = inject(AuthService);
  protected readonly kinds = kinds;
  protected readonly pages = [
    {
      id: 'overview',
      label: 'Dashboard',
      icon: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    },
    {
      id: 'students',
      label: 'Manage Students',
      icon: 'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7',
    },
    {
      id: 'companies',
      label: 'Manage Companies',
      icon: 'M4 21V3h12v18M16 10h5v11H2M8 8h4M8 12h4M8 16h4',
    },
    { id: 'jobs', label: 'Manage Jobs', icon: 'M3 7h18v14H3zM8 7V4h8v3M3 12q9 5 18 0' },
    { id: 'applications', label: 'Manage Applications', icon: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3' },
    { id: 'analytics', label: 'Placement Analytics', icon: 'M3 3v18h18M8 17v-5M13 17V6M18 17V9' },
  ] as const;
  protected readonly page = signal<(typeof this.pages)[number]>(this.pages[0]);
  constructor() {
    this.data.refresh();
  }
  protected refresh() {
    this.data.clear();
    this.data.refresh();
  }
}
