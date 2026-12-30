import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map, Observable } from 'rxjs';
import { AuthService } from './auth';

export const kinds = ['students', 'companies', 'jobs', 'applications'] as const;
export type Kind = (typeof kinds)[number];
export const statuses = ['Pending', 'Selected', 'Rejected'] as const;
const api = 'http://localhost:8080/api/';
type Raw = Record<string, unknown>;
function read(row: Raw, ...keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if ((typeof value === 'string' || typeof value === 'number') && String(value).trim())
      return String(value).trim();
  }
  return '';
}
// Project only known display fields. Never retain raw account objects in dashboard state.
function project(kind: Kind, row: Raw) {
  const id = read(row, 'id', kind.slice(0, -1) + 'Id');
  if (!id || id === '.' || id === '..') throw new Error();
  const studentId = read(row, 'studentId');
  const jobId = read(row, 'jobId');
  const status = read(row, 'status');
  if (kind === 'applications' && (!studentId || !jobId || !status)) throw new Error();
  return {
    id,
    studentId,
    jobId,
    companyId: read(row, 'companyId'),
    company: read(row, 'companyName'),
    title: read(row, 'jobTitle', 'title'),
    name:
      kind === 'companies'
        ? read(row, 'companyName', 'name')
        : read(row, 'name', 'studentName', 'fullName'),
    email: read(row, 'email'),
    branch: read(row, 'branch', 'department'),
    degree: read(row, 'degree', 'course'),
    year: read(row, 'graduationYear', 'passingYear'),
    location: read(row, 'location', 'city'),
    industry: read(row, 'industry', 'sector'),
    website: read(row, 'website'),
    skills: read(row, 'requiredSkills'),
    salary: read(row, 'salary'),
    eligibility: read(row, 'eligibility'),
    description: read(row, 'description'),
    status: statuses.find((s) => s.toLowerCase() === status.toLowerCase()) ?? status,
  };
}
type Item = ReturnType<typeof project>;
function parse(kind: Kind, value: unknown): Item[] {
  if (!Array.isArray(value)) throw new Error();
  const items = value.map((row: Raw) => project(kind, row));
  if (new Set(items.map((i) => i.id)).size !== items.length) throw new Error();
  return items;
}
export function index(items: Item[] | undefined) {
  return new Map(items?.map((i) => [i.id, i]));
}

@Injectable()
export class AdminData {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly destroy = inject(DestroyRef);
  readonly lists = signal<Partial<Record<Kind, Item[]>>>({});
  readonly errors = signal<Partial<Record<Kind, string>>>({});
  readonly loading = computed(() => kinds.filter((k) => !this.lists()[k] && !this.errors()[k]));
  readonly saving = signal(false);
  readonly busy = computed(() => this.saving() || this.loading().length > 0);
  readonly message = signal('');
  readonly error = signal('');
  private expired = false;
  private problem(err: unknown) {
    if (!(err instanceof HttpErrorResponse)) return 'Unexpected response. Check the API contract.';
    switch (err.status) {
      case 401:
        if (!this.expired) {
          this.expired = true;
          this.auth.logout();
        }
        return 'Session expired.';
      case 403:
        return 'Access denied. Administrator permission is required.';
      case 404:
        return 'Record or API route not found. Refresh and check availability.';
      case 409:
        return 'Conflict. Related records may prevent this change. Review dependencies before retrying.';
      case 0:
        return 'Connection lost. Refresh to check the latest data before retrying.';
      default:
        return 'Request failed (' + err.status + '). Please try again.';
    }
  }
  load(kind: Kind) {
    this.errors.update((e) => ({ ...e, [kind]: undefined }));
    this.lists.update((l) => ({ ...l, [kind]: undefined }));
    this.http
      .get<unknown>(api + kind)
      .pipe(
        map((value) => parse(kind, value)),
        takeUntilDestroyed(this.destroy),
      )
      .subscribe({
        next: (items) => this.lists.update((l) => ({ ...l, [kind]: items })),
        error: (err) => this.errors.update((e) => ({ ...e, [kind]: this.problem(err) })),
      });
  }
  refresh() {
    for (const kind of kinds) this.load(kind);
  }
  clear() {
    this.error.set('');
    this.message.set('');
  }
  private write(request: Observable<string>, kind: Kind, success: string) {
    if (this.busy()) return;
    this.clear();
    this.saving.set(true);
    request.pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: () => {
        this.saving.set(false);
        this.message.set(success);
        this.load(kind);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(this.problem(err));
      },
    });
  }
  remove(kind: Kind, id: string, label: string) {
    if (
      this.busy() ||
      !window.confirm(
        'Permanently delete ' +
          kind.slice(0, -1) +
          ' #' +
          id +
          ' (' +
          label +
          ')? This cannot be undone.',
      )
    )
      return;
    this.write(
      this.http.delete(api + kind + '/' + encodeURIComponent(id), { responseType: 'text' }),
      kind,
      'Deleted ' + kind.slice(0, -1) + ' #' + id + '.',
    );
  }
  update(id: string, status: string) {
    const current = this.lists().applications?.find((a) => a.id === id);
    if (!current || !statuses.some((s) => s === status) || current.status === status) return;
    this.write(
      this.http.put(api + 'applications/' + encodeURIComponent(id) + '/status', null, {
        params: { status },
        responseType: 'text',
      }),
      'applications',
      'Application #' + id + ' updated to ' + status + '.',
    );
  }
}
