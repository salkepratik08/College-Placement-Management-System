import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { vi } from 'vitest';
import { appConfig } from './app.config';
import { AuthService } from './auth';
import { Company } from './company';
import { CompanyData } from './company-data';

const jobs = 'http://localhost:8080/api/jobs/company';
const apps = 'http://localhost:8080/api/applications/company';
const draft = {
  jobTitle: 'Developer',
  location: 'Mumbai',
  description: 'Build software',
  requiredSkills: 'Java',
  salary: '6 LPA',
  eligibility: 'BTech',
};
const job = { ...draft, id: 7, companyId: 9, companyName: 'Hiring team' };
const application = { id: 8, jobId: 7, studentId: 123, status: 'PENDING' };
function setup() {
  TestBed.configureTestingModule({
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(Company);
  const http = TestBed.inject(HttpTestingController);
  const data = fixture.debugElement.injector.get(CompanyData);
  const page: HTMLElement = fixture.nativeElement;
  function render() {
    fixture.detectChanges();
  }
  function click(selector: string) {
    page.querySelector<HTMLButtonElement>(selector)!.click();
    render();
  }
  function fill(selector: string, value: string) {
    const input = page.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    render();
  }
  function load() {
    http.expectOne({ url: jobs, method: 'GET' }).flush([job]);
    http.expectOne({ url: apps, method: 'GET' }).flush([application]);
    render();
  }
  return { page, data, http, load, render, click, fill };
}
describe('Company dashboard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.inject(HttpTestingController).verify();
  });
  it('validates a posting, excludes ownership and prevents duplicate posts', () => {
    const { http, load, click, fill, page } = setup();
    load();
    click('nav button:nth-child(2)');
    click('button[type=submit]');
    expect(page.textContent).toContain('Enter a value');
    for (const [key, value] of Object.entries(draft)) fill('#' + key, value);
    click('button[type=submit]');
    click('button[type=submit]');
    const post = http.expectOne({ method: 'POST', url: jobs });
    expect(post.request.body).toEqual(draft);
    post.flush('Created');
    http.expectOne(jobs).flush([job]);
  });
  it('edits a populated form and retains it on a failed save', () => {
    const { http, load, click, fill, page, render } = setup();
    load();
    click('button[aria-label^=Edit]');
    expect(page.querySelector<HTMLInputElement>('#salary')?.value).toBe('6 LPA');
    fill('#salary', 'Negotiable');
    click('button[type=submit]');
    http.expectOne(jobs + '/7').flush(null, { status: 400, statusText: 'Invalid' });
    render();
    expect(page.textContent).toContain('rejected');
    click('button[type=submit]');
    const put = http.expectOne({ method: 'PUT', url: jobs + '/7' });
    expect(put.request.body).toEqual({ ...draft, salary: 'Negotiable' });
    put.flush(null);
    http.expectOne(jobs).flush([]);
  });
  it('requires confirmation and refreshes jobs and applications after deletion', () => {
    const { http, load, click } = setup();
    load();
    vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    click('.danger');
    http.expectNone(jobs + '/7');
    click('.danger');
    http.expectOne({ method: 'DELETE', url: jobs + '/7' }).flush(null);
    http.expectOne(jobs).flush([]);
    http.expectOne(apps).flush([]);
  });
  it('joins job titles and updates status with a query parameter and no body', () => {
    const { http, load, click, page, render } = setup();
    load();
    click('nav button:last-child');
    expect(page.querySelector('tbody')?.textContent).toContain('Developer');
    page.querySelector('select')!.value = 'Selected';
    click('td button');
    const put = http.expectOne({ method: 'PUT', url: apps + '/8/status?status=Selected' });
    expect(put.request.body).toBeNull();
    put.flush('Updated');
    http.expectOne(apps).flush([{ ...application, status: 'Selected' }]);
    render();
    expect(page.querySelector('[data-status=Selected]')).toBeTruthy();
  });
  it('counts unique students, allows partial failures and retries', () => {
    const { http, data, render, click } = setup();
    http.expectOne(jobs).flush(null, { status: 500, statusText: 'Error' });
    http
      .expectOne(apps)
      .flush([
        application,
        { ...application, id: 9, status: 'Selected' },
        { ...application, id: 10, status: 'SELECTED' },
      ]);
    render();
    expect(data.stats().map((s) => s.value)).toEqual([undefined, 3, 1, 1, 0]);
    click('p[role=alert] button');
    http.expectOne(jobs).flush([]);
    expect(data.stats()[0].value).toBe(0);
  });
  it('clears an unauthorized session', () => {
    const { http } = setup();
    const logout = vi.spyOn(TestBed.inject(AuthService), 'logout').mockImplementation(() => {});
    http.expectOne(jobs).flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne(apps).flush([]);
    expect(logout).toHaveBeenCalled();
  });
});
