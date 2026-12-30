import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, map } from 'rxjs';
import { AuthService } from './auth';

const jobsUrl = 'http://localhost:8080/api/jobs/company';
const appsUrl = 'http://localhost:8080/api/applications/company';
export const statuses = ['Pending', 'Selected', 'Rejected'] as const;
export type Status = (typeof statuses)[number];
export const labels = {
  jobTitle: 'Job title',
  location: 'Location',
  description: 'Description',
  requiredSkills: 'Required skills',
  salary: 'Salary',
  eligibility: 'Eligibility',
};
export type Draft = Record<keyof typeof labels, string>;
export type Id = number | string;
export interface Posting extends Draft {
  id: Id;
  companyName?: string;
  companyId?: Id;
}
export interface Application {
  id: Id;
  studentId: Id;
  jobId: Id;
  status: string;
}
const validId = (id: unknown) => typeof id === 'number' || (typeof id === 'string' && !!id.trim());
function checked<T extends { id: Id }>(items: T[], valid: (item: T) => boolean) {
  if (!Array.isArray(items) || items.some((item) => !item || !validId(item.id) || !valid(item)))
    throw new Error('Unexpected list');
  return items;
}

@Injectable()
export class CompanyData {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly destroy = inject(DestroyRef);
  readonly jobs = signal<Posting[] | null>(null);
  readonly applications = signal<Application[] | null>(null);
  readonly jobsError = signal('');
  readonly appsError = signal('');
  readonly error = signal('');
  readonly message = signal('');
  readonly saving = signal(false);
  readonly loadingJobs = computed(() => !this.jobs() && !this.jobsError());
  readonly loadingApps = computed(() => !this.applications() && !this.appsError());
  readonly stats = computed(() => {
    const apps = this.applications();
    const students = (status: Status) =>
      apps
        ? new Set(apps.filter((a) => a.status === status).map((a) => String(a.studentId))).size
        : undefined;
    return [
      { label: 'Total posted jobs', value: this.jobs()?.length },
      { label: 'Total applications', value: apps?.length },
      { label: 'Pending applications', value: apps?.filter((a) => a.status === 'Pending').length },
      { label: 'Selected students', value: students('Selected') },
      { label: 'Rejected students', value: students('Rejected') },
    ];
  });
  readonly rows = computed(() => {
    const titles = new Map(this.jobs()?.map((j) => [String(j.id), j.jobTitle]));
    return (
      this.applications()?.map((a) => ({
        ...a,
        title: titles.get(String(a.jobId)) || 'Job #' + a.jobId,
      })) ?? []
    );
  });
  private problem(e: unknown) {
    if (!(e instanceof HttpErrorResponse)) return 'Unexpected server response.';
    if (e.status === 401) {
      this.auth.logout();
      return 'Session expired.';
    }
    if (e.status === 403) return 'Your account does not have permission for this action.';
    if (e.status === 404) return 'Record unavailable. Refresh to load current data.';
    if (e.status === 409)
      return 'This change conflicts with existing records. Check for dependent applications before retrying.';
    if (e.status === 400 || e.status === 422)
      return 'The server rejected these values. Check the details and try again.';
    if (!e.status) return 'Connection lost. Refresh to check the latest data before retrying.';
    return 'Request failed (' + e.status + '). Please try again.';
  }
  loadJobs() {
    this.jobs.set(null);
    this.jobsError.set('');
    this.http
      .get<Posting[]>(jobsUrl)
      .pipe(
        map((items) => checked(items, (j) => typeof j.jobTitle === 'string')),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (items) => this.jobs.set(items),
        error: (e) => this.jobsError.set(this.problem(e)),
      });
  }
  loadApps() {
    this.applications.set(null);
    this.appsError.set('');
    this.http
      .get<Application[]>(appsUrl)
      .pipe(
        map((items) =>
          checked(
            items,
            (a) => validId(a.jobId) && validId(a.studentId) && typeof a.status === 'string',
          ).map((a) => ({
            ...a,
            status:
              statuses.find((s) => s.toLowerCase() === a.status.trim().toLowerCase()) ?? a.status,
          })),
        ),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (items) => this.applications.set(items),
        error: (e) => this.appsError.set(this.problem(e)),
      });
  }
  clear() {
    this.error.set('');
    this.message.set('');
  }
  private commit(request: Observable<string>, message: string, success: () => void) {
    if (this.saving()) return;
    this.clear();
    this.saving.set(true);
    request.pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: () => {
        this.saving.set(false);
        this.message.set(message);
        success();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(this.problem(e));
      },
    });
  }
  save(draft: Draft, job: Posting | null, done: () => void) {
    const { jobTitle, location, description, requiredSkills, salary, eligibility } = draft;
    const body = { jobTitle, location, description, requiredSkills, salary, eligibility };
    const request = job
      ? this.http.put(jobsUrl + '/' + encodeURIComponent(job.id), body, { responseType: 'text' })
      : this.http.post(jobsUrl, body, { responseType: 'text' });
    this.commit(request, job ? 'Job updated.' : 'Job posted.', () => {
      this.loadJobs();
      done();
    });
  }
  remove(job: Posting) {
    this.commit(
      this.http.delete(jobsUrl + '/' + encodeURIComponent(job.id), { responseType: 'text' }),
      'Job deleted.',
      () => {
        this.loadJobs();
        this.loadApps();
      },
    );
  }
  update(app: Application, value: string) {
    const status = statuses.find((s) => s === value);
    if (!status || status === app.status) return;
    this.commit(
      this.http.put(appsUrl + '/' + encodeURIComponent(app.id) + '/status', null, {
        params: { status },
        responseType: 'text',
      }),
      'Application #' + app.id + ' updated to ' + status + '.',
      () => this.loadApps(),
    );
  }
}
