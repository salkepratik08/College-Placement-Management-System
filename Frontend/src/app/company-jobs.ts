import { Component, computed, inject, input, output, signal } from '@angular/core';
import { CompanyData, Posting } from './company-data';
@Component({
  selector: 'app-company-jobs',
  styleUrl: './company-controls.css',
  template: ` @if (data.jobs()?.length) {
      @if (!overview()) {
        <div class="filters">
          <input
            type="search"
            aria-label="Search jobs"
            placeholder="Search titles, locations or skills"
            #search
            (input)="query.set(search.value)"
          />
          <select aria-label="Filter by location" #city (change)="location.set(city.value)">
            <option value="">All locations</option>
            @for (place of locations(); track place) {
              <option>{{ place }}</option>
            }
          </select>
        </div>
      }
      @for (job of results(); track job.id) {
        <article>
          <div>
            <h3>{{ job.jobTitle }}</h3>
            <div class="muted">{{ job.location }} · {{ job.salary }}</div>
          </div>
          <div class="actions">
            <button
              [disabled]="data.saving()"
              (click)="edit.emit(job)"
              [attr.aria-label]="'Edit ' + job.jobTitle"
            >
              Edit
            </button>
            <button
              class="danger"
              [disabled]="data.saving()"
              (click)="remove(job)"
              [attr.aria-label]="'Delete ' + job.jobTitle"
            >
              Delete
            </button>
          </div>
          <details>
            <summary>Job details</summary>
            <p>{{ job.description }}</p>
            <p>Required skills: {{ job.requiredSkills }}</p>
            <p>Eligibility: {{ job.eligibility }}</p>
          </details>
        </article>
      } @empty {
        <p role="status">No jobs match your search or location.</p>
      }
      @if (overview()) {
        <button (click)="more.emit()" [disabled]="data.saving()">Manage all jobs →</button>
      }
    } @else {
      <p>No jobs posted yet. Post a job to start receiving applications.</p>
    }`,
})
export class CompanyJobs {
  readonly overview = input(false);
  readonly edit = output<Posting>();
  readonly more = output<void>();
  protected readonly data = inject(CompanyData);
  protected readonly query = signal('');
  protected readonly location = signal('');
  protected readonly locations = computed(() =>
    [
      ...new Set(
        this.data
          .jobs()
          ?.map((j) => j.location)
          .filter(Boolean),
      ),
    ].sort(),
  );
  protected readonly results = computed(() => {
    const jobs = this.data.jobs() ?? [];
    if (this.overview()) return jobs.slice(0, 3);
    const q = this.query().trim().toLowerCase();
    return jobs.filter(
      (j) =>
        (!this.location() || this.location() === j.location) &&
        [j.jobTitle, j.location, j.requiredSkills].join(' ').toLowerCase().includes(q),
    );
  });
  protected remove(job: Posting) {
    if (
      !this.data.saving() &&
      window.confirm('Delete “' + job.jobTitle + '”? This cannot be undone.')
    )
      this.data.remove(job);
  }
}
