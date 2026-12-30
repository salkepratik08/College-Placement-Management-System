import { Component, computed, inject, input } from '@angular/core';
import { CompanyData, statuses } from './company-data';
@Component({
  selector: 'app-company-applications',
  styleUrl: './company-controls.css',
  template: ` @if (rows().length) {
      <table aria-label="Student applications">
        <thead>
          <tr>
            <th>Application ID</th>
            <th>Student ID</th>
            <th>Job title</th>
            <th>Status</th>
            @if (!overview()) {
              <th>Update status</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (app of rows(); track app.id) {
            <tr>
              <td data-label="Application ID">{{ app.id }}</td>
              <td data-label="Student ID">{{ app.studentId }}</td>
              <td data-label="Job title">{{ app.title }}</td>
              <td data-label="Status">
                <span [attr.data-status]="app.status">{{ app.status }}</span>
              </td>
              @if (!overview()) {
                <td>
                  <div class="actions">
                    <select
                      #choice
                      [attr.aria-label]="'Status for application ' + app.id"
                      [disabled]="data.saving()"
                    >
                      @for (status of statuses; track status) {
                        <option [selected]="status === app.status">{{ status }}</option>
                      }
                    </select>
                    <button
                      class="primary"
                      [disabled]="data.saving()"
                      [attr.aria-label]="'Update status for application ' + app.id"
                      (click)="data.update(app, choice.value)"
                    >
                      Update
                    </button>
                  </div>
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    } @else {
      <p>No student applications received yet.</p>
    }`,
})
export class CompanyApplications {
  readonly overview = input(false);
  protected readonly data = inject(CompanyData);
  protected readonly statuses = statuses;
  protected readonly rows = computed(() =>
    this.overview() ? this.data.rows().slice(0, 5) : this.data.rows(),
  );
}
