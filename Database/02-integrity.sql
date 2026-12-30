-- Apply once after preflight on a verified backup copy first. Never disable FK checks.
ALTER TABLE students MODIFY name VARCHAR(255) NOT NULL, MODIFY email VARCHAR(255) NOT NULL,
  ADD CONSTRAINT uk_students_email UNIQUE(email);
ALTER TABLE companies MODIFY email VARCHAR(255) NOT NULL,
  ADD CONSTRAINT uk_companies_email UNIQUE(email);
ALTER TABLE admins MODIFY password VARCHAR(255) NOT NULL;
ALTER TABLE jobs MODIFY job_title VARCHAR(255) NOT NULL,
  ADD INDEX idx_jobs_company_id(company_id),
  ADD CONSTRAINT fk_jobs_company FOREIGN KEY(company_id) REFERENCES companies(id)
  ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE job_applications MODIFY student_id BIGINT NOT NULL, MODIFY job_id BIGINT NOT NULL,
  MODIFY status VARCHAR(255) NOT NULL, ADD INDEX idx_app_job(job_id),
  ADD CONSTRAINT fk_apps_student FOREIGN KEY(student_id) REFERENCES students(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT fk_apps_job FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  ADD CONSTRAINT chk_application_status CHECK (CAST(status AS BINARY) IN ('Pending','Selected','Rejected'));
