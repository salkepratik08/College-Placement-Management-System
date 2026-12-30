# Database operations

Use the scripts in numeric order through 03 only for a new empty demo schema, after verifying the selected database. All scripts are intentionally unqualified. Never use an existing database as a scratch area.

00 reproduces table definitions without data or historical sequence counters. 01 checks prerequisites. 02 introduces per-table account email uniqueness, required fields with clean preconditions, three RESTRICT relationships and a case-sensitive status check. The existing uk_student_job composite index is preserved. 03 reports keys, column definitions and checks. Require the three FK rows to show RESTRICT for update and delete. Confirm the application index still covers student_id then job_id. 04 is an operator-reviewed reverse script only for a fully applied 02. Never run it as part of installation.

## Existing installations

A database with tables must skip 00. Before an approved rollout obtain a fresh protected dump, verify its checksum and restore it independently. Confirm the server matches the inspected types and utf8mb4_0900_ai_ci defaults. Freeze writes. Require all 01 issue counts to be zero. Check duplicate student/job pairs, the existing unique pair index and the absence of conflicting new names. Apply statements one at a time and verify metadata and all row values before resuming writes. Keep strict SQL and foreign key checks on.

The historical data precludes NOT NULL on students.password, companies.password, companies.company_name and jobs.company_id. Resolve each through verified recovery or documentary evidence before proposing a separate change. An email or company-name match alone is insufficient evidence. No default credential, reassignment, delete or cascade is included.

## Rollback

MySQL DDL can commit implicitly. A normal transaction rollback does not undo an ALTER TABLE sequence. Keep writes paused on any error. Compare actual SHOW CREATE TABLE output with the captured baseline. Reverse only successfully completed steps in reverse order, dropping the new foreign keys before supporting indexes and preserving uk_student_job. Never restore over an active original. Recover into a new restricted schema, compare row values, metadata and sequence state and obtain approval for any cutover. The reverse script requires a separate rehearsal and sign-off before real rollout.

## Sample data

Use the local-only DemoSeed helper as documented in README.md. It creates synthetic records through the application services and accepts passwords only from a private runtime environment. No credential values, private rows or backup files are supplied.
