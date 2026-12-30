# Placement Portal | College Placement Management System

Start with Project-report.pdf and Placement-Portal.pptx. Edit Project-report.docx, Placement-Portal.pptx and Viva-guide.docx before submitting. Replace the bracketed personal, course, institution and guide details. Regenerate the PDF after any personalization. The HTML editions use Diagrams and Screenshots as relative paths.

## Local demonstration

Use a clean development computer or disposable local MySQL instance. Do not point these steps at an existing application database.

1. Use a Java 21-compatible JDK (tested JDK 25), the supplied Maven wrapper, MySQL with enforced CHECK constraints (tested 26.7), Node.js 26.15.1 and npm 11.21.3. The first build downloads dependencies. Chrome was used for the visual checks.
2. In Workbench create a new schema with a unique name like placement_demo_a1b2c3d4e5f6 using utf8mb4 and utf8mb4_0900_ai_ci. The demo helper accepts exactly twelve lowercase hexadecimal characters after placement_demo_. Use a different suffix if it already exists. Confirm the schema is completely empty and selected with SELECT DATABASE(). Use a schema owner only for setup.
3. In that new schema run Database/00-empty-schema.sql, then 01-preflight.sql. Check strict mode and foreign key checks, and require all problem counts to be zero. Run 02-integrity.sql once and verify with 03-verify.sql. Keep all connection tabs pointed at the new demo database. Do not run 04-rollback.sql during installation. See Database/README.md.
4. Have the DBA supply a local account with SELECT, INSERT, UPDATE and DELETE only on the new schema. Use private process environment settings, never shared files, for the following variables.

| Variable | Value |
|---|---|
| PLACEMENT_DB_URL | jdbc:mysql://127.0.0.1:3306/placement_demo_a1b2c3d4e5f6 with your actual suffix |
| PLACEMENT_DB_USER | Demo database account |
| PLACEMENT_DB_PASSWORD | Its private credential |
| JWT_SECRET | A deployment-specific Base64 value encoding at least 32 random bytes, provided securely |
| PORT | Optional, leave at 8080 for this frontend |

5. Optional synthetic data for first Admin access. In the shell running Maven, also supply three different private demo passphrases as DEMO_ADMIN_PASSWORD, DEMO_STUDENT_PASSWORD and DEMO_COMPANY_PASSWORD through your secure environment manager. Use at least eight characters and at most 72 UTF-8 bytes. Set PLACEMENT_SEED_DEMO to YES only for this run. From Backend execute `.\mvnw.cmd -Dtest=DemoSeed test`. Confirm one passing test with no skips. It refuses a nonempty schema and creates one synthetic row per table in a single transaction. Remove the four seed variables from the shell afterward. The test class is excluded from the deployed application. Do not provision production accounts through it.
6. In Backend run `.\mvnw.cmd package` and then `.\mvnw.cmd spring-boot:run`. The database must already be initialized because Hibernate validates the schema. In Eclipse use File > Import > Maven > Existing Maven Projects and select Backend. Select Run > Run Configurations > Spring Boot App > PlacementManagementApplication > Environment. Supply or inherit the four application variables above, preserve the native environment and do not share a launch file with secrets. Select Apply and Run. Use only one backend launch method.
7. In Frontend run `npm.cmd ci`, then `npm.cmd start`. Visit http://localhost:4200/login. The development API is http://localhost:8080/api. Do not substitute a different browser origin without configuring CORS.
8. The synthetic logins use student@example.test, employer@example.test and admin@example.test. Use the corresponding role and private values from step 5. The accounts contain no real personal information. Public signup is limited to Student and Company. New registration returns to login. Browser refresh requires a fresh login.
9. For a demo, inspect the company posting, view the Pending application, change its status, then sign in as Student and verify the result. In Admin compare the two percentages, review records and cancel a delete. Avoid deleting demonstration data needed by later steps.

## Verification

See TESTING.md for commands and test boundaries. Set PLACEMENT_QA_SCHEMA only in a separate QA environment with an empty, migrated schema named placement_qa_ followed by twelve lowercase hex characters. Use a dedicated QA database account and set PLACEMENT_DB_URL to that same isolated schema. Keep PLACEMENT_SEED_DEMO unset. Never run write tests against real accounts.

## Package scope

Backend contains Java, tests and Maven wrapper files. Frontend contains Angular source and build metadata, without node_modules. Database contains sanitized DDL only. The demo dataset is defined in Backend/src/test/java/placement_management/DemoSeed.java. The app's working database, any private recovery information, real backups and build outputs are deliberately excluded.

## Operational limits

Local HTTP endpoints are for a controlled demonstration. Configure HTTPS, the actual allowed origin and a trusted API base before deployment. The in-memory session ends on refresh. Logout clears the local token rather than revoking it centrally. Existing accounts with incomplete registration data require verified recovery. No automatic account reset or company ownership inference is implemented.
