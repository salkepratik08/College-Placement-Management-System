# Source changes

Paths below are relative to the supplied project folders.

## Backend
Under src/main/java/placement_management

- controller/AdminController.java, CompanyController.java and StudentController.java handle login and registration outcomes where applicable.
- controller/ApiErrors.java adds shared REST error handling.
- repository/JobRepository.java and JobApplicationRepository.java support dependency checks.
- service/Fields.java centralizes validation and normalization.
- service/AdminService.java, CompanyService.java, StudentService.java, JobService.java and JobApplicationService.java cover account checks, job validation, ownership, application status, transactions and dependency handling.

Under src/test/java/placement_management, PlacementFlowTest.java exercises isolated HTTP integration. DemoSeed.java is supplied only in this distribution. The distribution's src/main/resources/application.properties uses external settings. Existing Eclipse settings were left alone.

## Frontend
Under src/app

- login.ts, login.html, registration.ts and registration.html cover validation, feedback and normalization.
- student-data.ts, job-board.ts and job-board.html handle job mapping, display and search.
- company-data.ts and company-editor.ts handle job errors and input limits.
- app.spec.ts, registration.spec.ts and student.spec.ts cover updated behavior.

## Reversal
Keep a separate copy of any subsequent edits. For source rollback restore the listed working files from a trusted pre-change revision and remove only additions from this change after review. Rebuild both projects. This distribution contains updated sources only. Database rollback is independent and described in Database/README.md. No change to the original database needs reversing.
