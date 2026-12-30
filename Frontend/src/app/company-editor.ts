import { Component, inject, input, linkedSignal, output } from '@angular/core';
import { form, FormField, pattern, required, maxLength } from '@angular/forms/signals';
import { CompanyData, Draft, labels, Posting } from './company-data';
@Component({
  selector: 'app-company-editor',
  imports: [FormField],
  styleUrl: './company-controls.css',
  template: ` <form novalidate (submit)="submit($event)">
    <fieldset [disabled]="data.saving()">
      <legend>Job details</legend>
      <p>All fields are required.</p>
      <div class="fields">
        @for (key of keys; track key) {
          <div [class.wide]="key === 'description'">
            <label [for]="key">{{ labels[key] }}</label>
            @if (key === 'description') {
              <textarea
                [id]="key"
                rows="5"
                [formField]="fields.description"
                [attr.aria-describedby]="key + '-error'"
              ></textarea>
            } @else {
              <input
                [id]="key"
                [formField]="fields[key]"
                [attr.aria-describedby]="key + '-error'"
              />
            }
            <small [id]="key + '-error'">
              @if (fields[key]().touched() && fields[key]().invalid()) {
                Enter a value for {{ labels[key] }} (up to 255 characters).
              }
            </small>
          </div>
        }
      </div>
      <div class="actions">
        <button class="primary" type="submit">
          {{ job() ? 'Save changes' : 'Post job' }}</button><button
          type="button"
          (click)="cancelled.emit()"
        >
          Cancel
        </button>
      </div>
    </fieldset>
  </form>`,
})
export class CompanyEditor {
  readonly job = input<Posting | null>(null);
  readonly saved = output<void>();
  readonly cancelled = output<void>();
  protected readonly data = inject(CompanyData);
  protected readonly labels = labels;
  protected readonly keys = Object.keys(labels) as (keyof Draft)[];
  private readonly draft = linkedSignal<Draft>(() => {
    const j = this.job();
    return {
      jobTitle: j?.jobTitle ?? '',
      location: j?.location ?? '',
      description: j?.description ?? '',
      requiredSkills: j?.requiredSkills ?? '',
      salary: j?.salary ?? '',
      eligibility: j?.eligibility ?? '',
    };
  });
  protected readonly fields = form(this.draft, (p) => {
    for (const key of this.keys) {
      required(p[key]);
      maxLength(p[key], 255);
      pattern(p[key], /\S/);
    }
  });
  protected submit(event: Event) {
    event.preventDefault();
    if (this.data.saving()) return;
    const value = { ...this.draft() };
    for (const key of this.keys) {
      this.fields[key]().markAsTouched();
      value[key] = value[key].trim();
    }
    if (this.fields().invalid()) {
      const key = this.keys.find((k) => this.fields[k]().invalid());
      if (key && event.target instanceof HTMLFormElement)
        event.target.querySelector<HTMLElement>('#' + key)?.focus();
      return;
    }
    this.data.save(value, this.job(), () => this.saved.emit());
  }
}
