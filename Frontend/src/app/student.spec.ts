import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { appConfig } from './app.config';
import { Student } from './student';
import { StudentData } from './student-data';

const base = 'http://localhost:8080/api/';
const history = base + 'applications/student';
const jobs = [
  { id: 1, title: 'Designer', company: { name: 'Studio' }, location: 'Delhi' },
  {
    jobId: 2,
    jobTitle: 'Engineer',
    requiredSkills: 'TypeScript',
    eligibility: 'Final year',
    location: 'Mumbai',
  },
];
function setup() {
  TestBed.configureTestingModule({
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(Student);
  const data = fixture.debugElement.injector.get(StudentData);
  const http = TestBed.inject(HttpTestingController);
  const page: HTMLElement = fixture.nativeElement;
  http.expectOne({ method: 'GET', url: base + 'jobs' }).flush(jobs);
  return { fixture, data, http, page };
}
describe('Student dashboard', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('filters jobs and prevents repeat submissions before and after refresh', () => {
    const { fixture, data, http, page } = setup();
    http.expectOne(history).flush([{ job: { id: 1 }, status: 'PENDING' }]);
    fixture.detectChanges();
    expect(page.querySelector('td')?.textContent).toContain('Designer');
    expect(page.querySelector('article button')?.hasAttribute('disabled')).toBe(true);
    const search = page.querySelector('input')!;
    search.value = 'typescript';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(page.querySelectorAll('article')).toHaveLength(1);
    expect(page.textContent).toContain('Eligibility: Final year');
    expect(page.textContent).toContain('Required skills: TypeScript');
    const button = page.querySelector<HTMLButtonElement>('article button')!;
    button.click();
    button.click();
    const req = http.expectOne({ method: 'POST', url: history + '/apply/2' });
    expect(req.request.body).toBeNull();
    req.flush('Success');
    http.expectOne(history).flush([
      { jobId: 1, status: 'Selected' },
      { jobId: 2, status: 'Pending' },
    ]);
    fixture.detectChanges();
    expect(button.disabled).toBe(true);
    expect(data.stats().map((stat) => stat.count)).toEqual([2, 2, 1, 1, 0]);
  });
  it('blocks submissions when history is unavailable and recovers on retry', () => {
    const { fixture, data, http, page } = setup();
    http.expectOne(history).flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(page.querySelector('article button')?.hasAttribute('disabled')).toBe(true);
    expect(data.stats()[1].count).toBeUndefined();
    page.querySelector<HTMLButtonElement>('[role=alert] button')!.click();
    http.expectOne(history).flush([{ jobId: 2, status: 'REJECTED' }]);
    fixture.detectChanges();
    expect(page.querySelector('article button')?.hasAttribute('disabled')).toBe(false);
    expect(page.querySelector('td span')?.textContent).toContain('Rejected');
  });
  it('reconciles duplicate responses without posting again', () => {
    const { data, http } = setup();
    http.expectOne(history).flush([]);
    const job = data.jobs()![0];
    data.apply(job);
    http.expectOne(history + '/apply/1').flush(null, { status: 409, statusText: 'Conflict' });
    http.expectOne(history).flush([]);
    data.apply(job);
    expect(data.failure()).toContain('already applied');
  });
});
