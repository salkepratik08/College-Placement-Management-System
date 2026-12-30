-- Require zero in every result, strict SQL mode and FK checks enabled. Review SHOW CREATE TABLE first.
SELECT DATABASE(),@@sql_mode,@@foreign_key_checks;
SELECT COUNT(*) student_issues FROM students WHERE name IS NULL OR TRIM(name)='' OR email IS NULL OR TRIM(email)='' OR LENGTH(email)<>LENGTH(TRIM(email));
SELECT COUNT(*) company_issues FROM companies WHERE email IS NULL OR TRIM(email)='' OR LENGTH(email)<>LENGTH(TRIM(email));
SELECT COUNT(*)-COUNT(DISTINCT TRIM(email)) AS duplicates FROM students UNION ALL SELECT COUNT(*)-COUNT(DISTINCT TRIM(email)) FROM companies;
SELECT COUNT(*) FROM admins WHERE password IS NULL OR TRIM(password)='';
SELECT COUNT(*) FROM jobs j LEFT JOIN companies c ON c.id=j.company_id WHERE (j.company_id IS NOT NULL AND c.id IS NULL) OR job_title IS NULL OR TRIM(job_title)='';
SELECT COUNT(*) FROM job_applications a LEFT JOIN jobs j ON j.id=a.job_id LEFT JOIN students s ON s.id=a.student_id WHERE j.id IS NULL OR s.id IS NULL OR a.status IS NULL OR CAST(a.status AS BINARY) NOT IN ('Pending','Selected','Rejected');
SELECT COUNT(*) FROM (SELECT 1 FROM job_applications GROUP BY student_id,job_id HAVING COUNT(*)>1) d;
