import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { AdminData, index, Kind, statuses } from './admin-data';

@Component({
  selector: 'app-admin-records',
  templateUrl: './admin-records.html',
  styleUrl: './admin-records.css',
})
export class AdminRecords {
  readonly kind = input.required<Kind>();
  protected readonly data = inject(AdminData);
  protected readonly query = signal('');

  protected readonly statuses = statuses;
  protected readonly label = computed(
    () =>
      ({ students: 'Student', companies: 'Company', jobs: 'Job', applications: 'Application' })[
        this.kind()
      ],
  );
  protected readonly filterLabel = computed(
    () =>
      ({
        students: 'Branch or email domain',
        companies: 'Industry or email domain',
        jobs: 'Location',
        applications: 'Status',
      })[this.kind()],
  );
  protected readonly rows = computed(() => {
    const lists = this.data.lists();
    const kind = this.kind();
    const students = index(lists.students);
    const jobs = index(lists.jobs);
    const companies = index(lists.companies);
    return lists[kind]?.map((item) => {
      const job = kind === 'jobs' ? item : jobs.get(item.jobId);
      const companyId = job?.companyId || item.companyId;
      const company =
        companies.get(companyId)?.name ||
        job?.company ||
        item.company ||
        (companyId ? 'Company #' + companyId : '—');
      const domain = item.email.split('@')[1] || 'Unspecified';
      let title = item.name || this.label() + ' #' + item.id;
      let group = '';
      let details: Record<string, string> = {};
      switch (kind) {
        case 'students':
          group = item.branch || domain;
          details = {
            Email: item.email,
            Branch: item.branch,
            Degree: item.degree,
            'Graduation year': item.year,
          };
          break;
        case 'companies':
          group = item.industry || domain;
          details = {
            Email: item.email,
            Industry: item.industry,
            Location: item.location,
            Website: item.website,
          };
          break;
        case 'jobs':
          title = item.title || 'Job #' + item.id;
          group = item.location || 'Unspecified';
          details = {
            Company: company,
            Location: item.location,
            'Required skills': item.skills,
            Salary: item.salary,
            Eligibility: item.eligibility,
          };
          break;
        case 'applications':
          group = item.status;
          title = students.get(item.studentId)?.name || 'Student #' + item.studentId;
          details = {
            'Student ID': item.studentId,
            'Job ID': item.jobId,
            'Job title': job?.title || 'Job #' + item.jobId,
            Company: company,
          };
      }
      const fields = Object.entries(details).filter(([, v]) => v);
      return {
        id: item.id,
        email: item.email,
        company,
        title,
        group,
        fields,
        status: item.status,
        description: item.description,
        search: [item.id, title, group, ...Object.values(details), item.description]
          .join(' ')
          .toLowerCase(),
      };
    });
  });
  protected readonly groups = computed(() =>
    [...new Set(this.rows()?.map((row) => row.group))].sort(),
  );
  protected readonly filter = linkedSignal<string[], string>({
    source: this.groups,
    computation: (options, previous) => {
      const selected = previous?.value ?? '';
      return !this.rows() || options.includes(selected) ? selected : '';
    },
  });
  protected readonly results = computed(() => {
    const term = this.query().trim().toLowerCase();
    return (
      this.rows()?.filter(
        (row) => (!this.filter() || row.group === this.filter()) && row.search.includes(term),
      ) ?? []
    );
  });
}
