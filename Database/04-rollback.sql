-- Reverse only completed statements. Preserve uk_student_job and all existing data.
ALTER TABLE job_applications DROP FOREIGN KEY fk_apps_student, DROP FOREIGN KEY fk_apps_job, DROP CHECK chk_application_status;
ALTER TABLE job_applications DROP INDEX idx_app_job, MODIFY student_id BIGINT NULL, MODIFY job_id BIGINT NULL, MODIFY status VARCHAR(255) NULL;
ALTER TABLE jobs DROP FOREIGN KEY fk_jobs_company;
ALTER TABLE jobs DROP INDEX idx_jobs_company_id, MODIFY job_title VARCHAR(255) NULL;
ALTER TABLE admins MODIFY password VARCHAR(255) NULL;
ALTER TABLE companies DROP INDEX uk_companies_email, MODIFY email VARCHAR(255) NULL;
ALTER TABLE students DROP INDEX uk_students_email, MODIFY name VARCHAR(255) NULL, MODIFY email VARCHAR(255) NULL;
