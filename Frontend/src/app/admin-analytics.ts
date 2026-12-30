import { Component, computed, inject, input, output } from '@angular/core';
import { AdminData, index, kinds, statuses } from './admin-data';

function rate(count: number, total: number) {
  return total ? Math.round((10000 * count) / total) / 100 : 0;
}
@Component({
  selector: 'app-admin-analytics',
  templateUrl: './admin-analytics.html',
  styleUrl: './admin-analytics.css',
})
export class AdminAnalytics {
  readonly expanded = input(false);
  readonly expand = output<void>();
  private readonly data = inject(AdminData);
  readonly metrics = computed(() => {
    const lists = this.data.lists();
    const apps = lists.applications;
    const totals = kinds.map((label) => ({ label: 'Total ' + label, value: lists[label]?.length }));
    const distribution: { label: string; value: number | undefined }[] = statuses.map((label) => ({
      label,
      value: apps?.filter((a) => a.status === label).length,
    }));
    const selected = new Set(apps?.filter((a) => a.status === 'Selected').map((a) => a.studentId));
    const registered = lists.students?.filter((s) => selected.has(s.id)).length;
    const other = apps?.filter((a) => !statuses.some((s) => s === a.status)).length;
    const cards = [
      ...totals,
      ...distribution.map((d) => ({ ...d, label: d.label + ' applications' })),
      { label: 'Distinct selected students', value: apps ? selected.size : undefined },
    ];
    if (other) distribution.push({ label: 'Other', value: other });
    return {
      cards,
      totals,
      distribution,
      registered,
      selection: apps ? rate(distribution[1].value ?? 0, apps.length) : undefined,
      placement: apps && lists.students ? rate(registered ?? 0, lists.students.length) : undefined,
      apps: apps?.length,
      students: lists.students?.length,
    };
  });
  protected readonly companies = computed(() => {
    const { companies, jobs } = this.data.lists();
    if (!jobs) return null;
    const names = index(companies);
    const counts = new Map<string, { label: string; value: number }>();
    const byName = new Map(companies?.map((c) => [c.name, c.id]));
    for (const c of companies ?? [])
      counts.set(c.id, { label: (c.name || 'Company') + ' #' + c.id, value: 0 });
    for (const j of jobs) {
      const id = j.companyId || byName.get(j.company) || 'name:' + j.company;
      const entry = counts.get(id) ?? {
        label:
          (names.get(id)?.name || j.company || 'Unknown company') + (j.companyId ? ' #' + id : ''),
        value: 0,
      };
      entry.value++;
      counts.set(id, entry);
    }
    return [...counts.values()].sort((a, b) => b.value - a.value);
  });
  protected readonly maximum = computed(() =>
    Math.max(...this.metrics().totals.map((t) => t.value ?? 0)),
  );
  protected width(value: number | undefined, total: number | undefined) {
    return rate(value ?? 0, total ?? 0);
  }
}
