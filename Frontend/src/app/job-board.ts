import { Component, computed, inject, signal } from '@angular/core';
import { StudentData } from './student-data';
@Component({
  selector: 'app-job-board',
  templateUrl: './job-board.html',
  styleUrl: './job-board.css',
})
export class JobBoard {
  protected readonly data = inject(StudentData);
  protected readonly query = signal('');
  protected readonly location = signal('');
  protected readonly filter = signal('');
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
    const search = this.query().trim().toLowerCase();
    return this.data
      .jobs()
      ?.filter(
        (j) =>
          (!this.location() || this.location() === j.location) &&
          (!this.filter() || this.data.applied().has(j.id) === (this.filter() === 'applied')) &&
          [
            j.title,
            j.company,
            j.description,
            j.type,
            j.location,
            j.requiredSkills,
            j.eligibility,
          ].some((value) => value.toLowerCase().includes(search)),
      );
  });
  protected reset() {
    this.query.set('');
    this.location.set('');
    this.filter.set('');
  }
}
