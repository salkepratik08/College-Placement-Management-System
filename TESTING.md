# Verification report

## Commands and evidence

| Scope | Execution | Result |
|---|---|---|
| Angular production | npm.cmd run build | Passed, 268.28 kB initial bundle |
| Angular automated | npm.cmd test -- --watch=false | 44 passed across 5 files |
| Spring | Maven wrapper -B package with external properties, loopback random port and a dedicated MySQL schema | 4 passed and JAR produced |
| HTTP integration | PlacementFlowTest, included in the four Maven results | Real Spring HTTP, JWT validation, BCrypt, JPA and isolated MySQL |
| Chrome | Temporary BrowserQA test, Playwright Core and Chrome, final run | Passed, 14 screens at 7 widths and 14 axe scans |
| Sample data | Maven wrapper -o -B -Dtest=DemoSeed test on a fresh demo schema | 1 passed, 1 row per table verified |
| Data integrity | Read-only source comparison plus separate restore and migration rehearsal | 17 equal rows in 5 tables before and after forward migration on copies |

The browser and seed runs are separate from the four tests in the package run. Repeated earlier browser runs are excluded from the final numbers.

## Test cases

| ID | Exercise | Expected and observed | Boundary |
|---|---|---|---|
| A01 | Login as all three roles | Role-specific dashboard, protected routes and logout | Angular mocked HTTP and Chrome |
| A02 | Login with a wrong password or no bearer | 401 | Real isolated API |
| A03 | Invalid bearer and expired signed token | 401 in both cases | Real isolated API |
| A04 | Wrong role and unauthenticated Admin creation | 403 for wrong role, 401 for anonymous | Real isolated API |
| A05 | Sign out, 401, expiry and re-login | Previous display name removed, missing name falls back | Angular mocks |
| R01 | Student and company registration | 200, authenticated afterward through login | Real isolated API and Chrome |
| R02 | Empty name, invalid email and short password | 400 | Real isolated API |
| R03 | Repeated email, including capitalization and whitespace | 409 | Real isolated API |
| R04 | Mismatched confirmation and password length bounds | No request for invalid submissions | Angular mocks |
| C01 | Create and edit a job | Revised title visible in jobs | Real isolated API and Chrome |
| C02 | Another company reads applications or edits, deletes or decides | Empty scoped list and 404 for unavailable targets | Real isolated API |
| S01 | Search by Angular skill and expand eligibility | Relevant job and criteria shown | Chrome with QA server |
| S02 | Submit twice, check personal list from second student | First 200, duplicate 409, second student sees no records | Real isolated API |
| C03 | Unsupported status, then Selected and Rejected | Invalid 400 and valid results visible to student | Real isolated API |
| M01 | Read all collections, change status and delete dependent parents | Reads 200, status saved and conflicts 409 | Real isolated API |
| M02 | Delete synthetic records in dependency order | Success, repeated delete of absent application 404 | Real isolated API |
| M03 | Cancel deletion and simulate failed requests | No unwanted delete, retained records and retry | Angular mocked HTTP |
| M04 | Analytics on repeated selections and empty lists | Correct distinct counts and zero handling | Angular mocks and visual browser check |
| D01 | Restore and apply DDL to separate copy | Three restrictive keys, two new email indexes, retained pair index and status check | Real isolated MySQL |
| U01 | Verify responsive layout | No detected horizontal overflow or selected-control overlap | Chrome |

## How to reproduce

Angular tests use the Angular HTTP testing controller. The Java login tests use mocked repositories and JWT generation with actual BCrypt comparisons. The main Spring context test requires a configured database. PlacementFlowTest needs PLACEMENT_QA_SCHEMA set to a fresh isolated migrated local schema and a user scoped to it. Run the Maven package command from the installation guide with the QA variables. Without the QA flag the integration test skips. Test accounts are generated per run. The flow leaves synthetic data, so use a new disposable schema for each independent assessment.

The one-off browser harness loaded the compiled assets and forwarded each application API request to a real loopback Spring Boot test server on a random port. It did not stub the application results. This tested UI-to-backend behavior but not the development server's network routing, production TLS or real deployment CORS. The harness was temporary. Repeat the student, company and administrator steps from README.md manually to reproduce the screenshots.

The captured views are login, registration, editor, job listing, job search, company overview, review, student outcome, Admin overview, analytics and the four Admin record pages. Viewport widths were 320, 390, 768, 861, 901, 1024 and 1366 pixels. axe-core reported zero violations at the final desktop size on these views. These measurements are not a full manual accessibility or PDF accessibility certification.

## Remaining checks

Production migration, live user recovery, deletion of historical records and changes to deployment settings were not performed. No performance or high-concurrency guarantee is claimed. A future release should add keyboard and screen-reader testing, concurrency testing, controlled secret rotation and off-device recovery rehearsal.
