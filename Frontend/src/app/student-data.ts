import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { map } from 'rxjs';
import { AuthService } from './auth';

const api = 'http://localhost:8080/api/';
const applications = api + 'applications/student';
type Row = Record<string, unknown>;
function row(value: unknown): Row {
  return typeof value === 'object' && value !== null ? (value as Row) : {};
}
function text(...values: unknown[]) {
  for (const v of values)
    if ((typeof v === 'string' || typeof v === 'number') && String(v).trim())
      return String(v).trim();
  return '';
}
function list(value: unknown, key: string): Row[] {
  const body = row(value);
  const items = Array.isArray(value) ? value : (body[key] ?? body['data']);
  if (!Array.isArray(items)) throw new Error('Expected a list');
  return items.map(row);
}
function job(data: Row) {
  const company = row(data['company']);
  return {
    id: text(data['jobId'], data['id']),
    title: text(data['title'], data['jobTitle'], data['role']),
    company: text(data['companyName'], company['companyName'], company['name'], data['company']),
    location: text(data['location'], data['jobLocation']),
    description: text(data['description'], data['jobDescription']),
    salary: text(data['salary'], data['package'], data['salaryPackage']),
    requiredSkills: text(data['requiredSkills'], data['requirements'], data['skills']),
    eligibility: text(data['eligibility'], data['eligibilityCriteria']),
    deadline: text(data['deadline'], data['lastDateToApply'], data['applicationDeadline']),
    type: text(data['jobType'], data['employmentType']),
  };
}
export type Job = ReturnType<typeof job>;
function parseJobs(value: unknown) {
  const jobs = list(value, 'jobs').map(job);
  if (jobs.some((j) => !j.id || !j.title) || new Set(jobs.map((j) => j.id)).size !== jobs.length)
    throw new Error('Invalid job');
  return jobs;
}
function parseApplications(value: unknown) {
  return list(value, 'applications').map((data) => {
    const nested = job(row(data['job']));
    const flat = job(data);
    const id = text(data['jobId'], nested.id);
    if (!id) throw new Error('Missing job reference');
    const status = text(data['status'], data['applicationStatus']).toLowerCase();
    return {
      id,
      title: nested.title || flat.title,
      company: nested.company || flat.company,
      status: status ? status[0].toUpperCase() + status.slice(1) : 'Unknown',
    };
  });
}

@Injectable()
export class StudentData {
  private readonly http = inject(HttpClient);
  private readonly destroy = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  readonly jobs = signal<Job[] | null>(null);
  private readonly records = signal<ReturnType<typeof parseApplications> | null>(null);
  readonly jobError = signal('');
  readonly historyError = signal('');
  readonly notice = signal('');
  readonly failure = signal('');
  readonly sending = signal('');
  private readonly confirmed = signal<string[]>([]);
  readonly history = computed(() => {
    const jobs = new Map(this.jobs()?.map((j) => [j.id, j]));
    return (
      this.records()?.map((a) => ({
        ...a,
        title: a.title || jobs.get(a.id)?.title || 'Job #' + a.id,
        company: a.company || jobs.get(a.id)?.company,
      })) ?? null
    );
  });
  readonly applied = computed(
    () => new Set([...this.confirmed(), ...(this.records()?.map((a) => a.id) ?? [])]),
  );
  readonly stats = computed(() => {
    const apps = this.records();
    return [
      { label: 'Job listings', count: this.jobs()?.length },
      { label: 'Applications', count: apps?.length },
      ...['Pending', 'Selected', 'Rejected'].map((label) => ({
        label,
        count: apps?.filter((a) => a.status === label).length,
      })),
    ];
  });
  private problem(err: unknown) {
    if (!(err instanceof HttpErrorResponse))
      return 'Unexpected response from the placement server.';
    if (err.status === 401) {
      this.auth.logout();
      return 'Session expired.';
    }
    if (err.status === 403) return 'Access denied for this account.';
    if (!err.status) return 'Cannot reach the placement server.';
    return 'Request failed (' + err.status + ').';
  }
  loadJobs() {
    this.jobError.set('');
    this.jobs.set(null);
    this.http
      .get<unknown>(api + 'jobs')
      .pipe(map(parseJobs), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (jobs) => this.jobs.set(jobs),
        error: (err) => this.jobError.set(this.problem(err)),
      });
  }
  loadHistory() {
    this.historyError.set('');
    this.records.set(null);
    this.http
      .get<unknown>(applications)
      .pipe(map(parseApplications), takeUntilDestroyed(this.destroy))
      .subscribe({
        next: (apps) => this.records.set(apps),
        error: (err) => this.historyError.set(this.problem(err)),
      });
  }
  apply(j: Job) {
    if (!this.records() || this.sending() || this.applied().has(j.id)) return;
    this.failure.set('');
    this.notice.set('');
    this.sending.set(j.id);
    this.http
      .post(applications + '/apply/' + encodeURIComponent(j.id), null, { responseType: 'text' })
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => {
          this.confirmed.update((ids) => [...ids, j.id]);
          this.notice.set('Application submitted for ' + j.title + '.');
          this.sending.set('');
          this.loadHistory();
        },
        error: (err: HttpErrorResponse) => {
          this.sending.set('');
          const duplicate =
            err.status === 409 ||
            (err.status === 400 &&
              /already applied|duplicate application/i.test(String(err.error)));
          if (duplicate) {
            this.confirmed.update((ids) => [...ids, j.id]);
            this.failure.set('You already applied for ' + j.title + '.');
          } else
            this.failure.set(
              'Could not confirm your application for ' + j.title + '. ' + this.problem(err),
            );
          if (err.status !== 401) this.loadHistory();
        },
      });
  }
}
