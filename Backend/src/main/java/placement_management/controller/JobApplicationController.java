package placement_management.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;

import placement_management.entity.JobApplication;
import placement_management.service.JobApplicationService;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin("http://localhost:4200")
public class JobApplicationController {

    @Autowired
    private JobApplicationService jobApplicationService;

    // Existing Admin APIs

    @PostMapping
    public JobApplication saveApplication(
            @RequestBody JobApplication application) {

        return jobApplicationService.saveApplication(
                application);
    }

    @GetMapping
    public List<JobApplication> getAllApplications() {

        return jobApplicationService.getAllApplications();
    }

    @GetMapping("/{id}")
    public JobApplication getApplicationById(
            @PathVariable Long id) {

        return jobApplicationService.getApplicationById(id);
    }

    @PutMapping("/{id}/status")
    public JobApplication updateStatus(
            @PathVariable Long id,
            @RequestParam String status) {

        return jobApplicationService.updateStatus(
                id, status);
    }

    @DeleteMapping("/{id}")
    public void deleteApplication(
            @PathVariable Long id) {

        jobApplicationService.deleteApplication(id);
    }

    // Student Apply for Job

    @PostMapping("/student/apply/{jobId}")
    public ResponseEntity<JobApplication> applyForJob(
            @PathVariable Long jobId,
            Authentication authentication) {

        String email = authentication.getName();

        JobApplication application =
            jobApplicationService.applyForJob(
                jobId, email);

        return ResponseEntity.ok(application);
    }

    // Student View Own Applications

    @GetMapping("/student")
    public List<JobApplication> getStudentApplications(
            Authentication authentication) {

        String email = authentication.getName();

        return jobApplicationService
                .getStudentApplications(email);
    }

    // Company View Own Job Applications

    @GetMapping("/company")
    public List<JobApplication> getCompanyApplications(
            Authentication authentication) {

        String email = authentication.getName();

        return jobApplicationService
                .getCompanyApplications(email);
    }

    // Company Update Application Status

    @PutMapping("/company/{id}/status")
    public ResponseEntity<JobApplication>
            updateCompanyApplicationStatus(
                @PathVariable Long id,
                @RequestParam String status,
                Authentication authentication) {

        String email = authentication.getName();

        JobApplication application =
            jobApplicationService
                .updateCompanyApplicationStatus(
                    id, status, email);

        return ResponseEntity.ok(application);
    }
}