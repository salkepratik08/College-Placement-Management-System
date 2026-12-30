import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from './auth';
import { StudentData } from './student-data';
import { JobBoard } from './job-board';
@Component({
  providers: [StudentData],
  imports: [JobBoard],
  templateUrl: './student.html',
  styleUrl: './student.css',
})
export class Student {
  protected readonly auth = inject(AuthService);
  protected readonly data = inject(StudentData);
  protected readonly pages = ['Overview', 'Available jobs', 'My applications'];
  protected readonly page = signal('Overview');
  protected readonly busy = computed(
    () =>
      this.data.sending() ||
      (!this.data.jobs() && !this.data.jobError()) ||
      (!this.data.history() && !this.data.historyError()),
  );
  constructor() {
    this.refresh();
  }
  protected refresh() {
    this.data.loadJobs();
    this.data.loadHistory();
  }
}
