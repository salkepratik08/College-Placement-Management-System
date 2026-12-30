import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { appConfig } from './app.config';
import { AuthService } from './auth';
import { Admin } from './admin';
import { AdminAnalytics } from './admin-analytics';
import { AdminData, kinds } from './admin-data';

const api = 'http://localhost:8080/api/';
const hidden = crypto.randomUUID();
const records = {
  students: [
    { id: 1, name: 'Ada', email: 'ada@example.org', branch: 'IT', password: hidden },
    { id: 2, name: 'Lina', branch: 'ECE' },
  ],
  companies: [{ id: 4, companyName: 'Studio', email: 'jobs@example.org', passwordHash: hidden }],
  jobs: [
    { id: 5, jobTitle: 'Engineer', companyId: 4, location: 'Delhi', requiredSkills: 'Angular' },
  ],
  applications: [
    { id: 6, studentId: 1, jobId: 5, status: 'PENDING' },
    { id: 7, studentId: 1, jobId: 5, status: 'Selected' },
    { id: 8, studentId: 1, jobId: 5, status: 'Selected' },
    { id: 9, studentId: 3, jobId: 42, status: 'Selected' },
    { id: 10, studentId: 2, jobId: 5, status: 'Rejected' },
  ],
};
function setup(empty = false) {
  TestBed.configureTestingModule({
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(Admin);
  const data = fixture.debugElement.injector.get(AdminData);
  const http = TestBed.inject(HttpTestingController);
  const page: HTMLElement = fixture.nativeElement;
  const render = () => fixture.detectChanges();
  const click = (s: string) => {
    page.querySelector<HTMLButtonElement>(s)!.click();
    render();
  };
  const navigate = (n: number) => click('nav button:nth-child(' + n + ')');
  for (const k of kinds)
    http.expectOne({ method: 'GET', url: api + k }).flush(empty ? [] : records[k]);
  render();
  const analytics: AdminAnalytics = fixture.debugElement.query(
    By.directive(AdminAnalytics),
  ).componentInstance;
  return { http, data, page, render, click, navigate, analytics };
}
describe('Admin panel', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.inject(HttpTestingController).verify();
  });
  it('separates selected applications, unique students and registered placements', () => {
    const { analytics, navigate, page } = setup();
    const m = analytics.metrics();
    expect(m.cards.map((c) => c.value)).toEqual([2, 1, 1, 5, 1, 3, 1, 2]);
    expect(m.selection).toBe(60);
    expect(m.placement).toBe(50);
    navigate(6);
    expect(page.textContent).toContain('Studio #4');
  });
  it('handles zero denominators', () => {
    const { analytics } = setup(true);
    expect(analytics.metrics()).toMatchObject({ selection: 0, placement: 0 });
  });
  it('projects only safe fields and filters students by branch and search', () => {
    const { data, navigate, page, render, click } = setup();
    expect(JSON.stringify(data.lists()).includes(hidden)).toBe(false);
    navigate(2);
    const input = page.querySelector('input')!;
    input.value = 'ADA';
    input.dispatchEvent(new Event('input'));
    render();
    expect(page.querySelectorAll('article')).toHaveLength(1);
    const filter = page.querySelector('select')!;
    filter.value = 'ECE';
    filter.dispatchEvent(new Event('change'));
    render();
    expect(page.textContent).toContain('No matching');
    click('.toolbar button');
    expect(page.querySelectorAll('article')).toHaveLength(2);
    navigate(3);
    expect(page.textContent?.includes(hidden)).toBe(false);
  });
  it('resolves names and IDs and sends only one status request', () => {
    const { navigate, page, click, http, data } = setup();
    navigate(5);
    for (const text of ['Ada', 'Engineer', 'Studio', 'Student #3', 'Job #42'])
      expect(page.textContent).toContain(text);
    page.querySelector<HTMLSelectElement>('.actions select')!.value = 'Selected';
    click('.primary');
    click('.primary');
    const put = http.expectOne({
      method: 'PUT',
      url: api + 'applications/6/status?status=Selected',
    });
    expect(put.request.body).toBeNull();
    put.flush(null);
    http
      .expectOne(api + 'applications')
      .flush([{ ...records.applications[0], status: 'Selected' }]);
    expect(data.lists().applications?.[0].status).toBe('Selected');
  });
  kinds.forEach((kind, i) =>
    it('confirms and deletes only the targeted ' + kind + ' record', () => {
      const { navigate, click, http, data } = setup();
      navigate(i + 2);
      vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
      click('.danger');
      http.expectNone((req) => req.method === 'DELETE');
      click('.danger');
      click('.danger');
      http.expectOne({ method: 'DELETE', url: api + kind + '/' + records[kind][0].id }).flush(null);
      http.expectOne({ method: 'GET', url: api + kind }).flush(records[kind].slice(1));
      expect(data.lists()[kind]?.length).toBe(records[kind].length - 1);
    }),
  );
  for (const [code, expected] of [
    [403, 'Access denied'],
    [404, 'not found'],
    [409, 'Conflict'],
  ] as const) {
    it('preserves records on ' + code, () => {
      const { navigate, click, http, data } = setup();
      navigate(2);
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      click('.danger');
      http.expectOne(api + 'students/1').flush(null, { status: code, statusText: 'Failure' });
      expect(data.error()).toContain(expected);
      expect(data.lists().students).toHaveLength(2);
      expect(data.busy()).toBe(false);
    });
  }
  it('distinguishes failed counts from zero and supports retry', () => {
    const { data, analytics, http, render, click } = setup();
    data.load('students');
    http.expectOne(api + 'students').flush({ unexpected: [] });
    render();
    expect(analytics.metrics().placement).toBeUndefined();
    click('p[role=alert] button');
    http.expectOne(api + 'students').flush(records.students);
    expect(analytics.metrics().placement).toBe(50);
  });
  it('clears a filter when the last matching record is deleted', () => {
    const { navigate, page, render, http, click } = setup();
    navigate(2);
    const filter = page.querySelector('select')!;
    filter.value = 'IT';
    filter.dispatchEvent(new Event('change'));
    render();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    click('.danger');
    http.expectOne(api + 'students/1').flush(null);
    http.expectOne(api + 'students').flush(records.students.slice(1));
    render();
    expect(page.querySelector('article')?.textContent).toContain('Lina');
    expect(page.querySelector('select')?.value).toBe('');
  });
  it('ends unauthorized sessions', () => {
    const { data, http } = setup();
    const logout = vi.spyOn(TestBed.inject(AuthService), 'logout').mockImplementation(() => {});
    data.load('jobs');
    http.expectOne(api + 'jobs').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(logout).toHaveBeenCalledOnce();
  });
});
