import { Component, inject, signal, viewChild, ElementRef } from '@angular/core';
import { AuthService } from './auth';
import { CompanyData, Posting } from './company-data';
import { CompanyJobs } from './company-jobs';
import { CompanyApplications } from './company-applications';
import { CompanyEditor } from './company-editor';

const pages = ['Dashboard', 'Post New Job', 'Manage Jobs', 'Student Applications'] as const;
type Page = (typeof pages)[number];
@Component({
  providers: [CompanyData],
  imports: [CompanyJobs, CompanyApplications, CompanyEditor],
  templateUrl: './company.html',
  styleUrl: './company.css',
})
export class Company {
  protected readonly auth = inject(AuthService);
  protected readonly data = inject(CompanyData);
  protected readonly pages = pages;
  protected readonly icons = [
    'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    'M12 5v14M5 12h14M2 2h20v20H2z',
    'M3 7h18v14H3zM8 7V4h8v3M3 12q9 5 18 0',
    'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',
  ];
  protected readonly page = signal<Page>('Dashboard');
  protected readonly editing = signal<Posting | null>(null);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  constructor() {
    this.refresh();
  }
  protected refresh() {
    this.data.loadJobs();
    this.data.loadApps();
  }
  protected go(page: Page, job: Posting | null = null, keepMessage = false) {
    if (this.data.saving()) return;
    if (!keepMessage) this.data.clear();
    this.editing.set(job);
    this.page.set(page);
    this.heading().nativeElement.focus();
  }
}
