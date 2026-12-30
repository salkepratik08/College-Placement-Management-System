package placement_management.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;

import placement_management.entity.Job;
import placement_management.service.JobService;

@RestController
@RequestMapping("/api/jobs")
@CrossOrigin("http://localhost:4200")
public class JobController {

    @Autowired
    private JobService jobService;

    // Existing APIs

    @PostMapping
    public Job saveJob(@RequestBody Job job) {
        return jobService.saveJob(job);
    }

    @GetMapping
    public List<Job> getAllJobs() {
        return jobService.getAllJobs();
    }

    @GetMapping("/{id}")
    public Job getJobById(@PathVariable Long id) {
        return jobService.getJobById(id);
    }

    @DeleteMapping("/{id}")
    public void deleteJob(@PathVariable Long id) {
        jobService.deleteJob(id);
    }

    // Company Create Job

    @PostMapping("/company")
    public ResponseEntity<?> createCompanyJob(
            @RequestBody Job job,
            Authentication authentication) {

        String email = authentication.getName();

        Job savedJob = jobService.createCompanyJob(
                job, email);

        return ResponseEntity.ok(savedJob);
    }

    // Company View Own Jobs

    @GetMapping("/company")
    public List<Job> getCompanyJobs(
            Authentication authentication) {

        String email = authentication.getName();

        return jobService.getCompanyJobs(email);
    }

    // Company Update Own Job

    @PutMapping("/company/{id}")
    public ResponseEntity<?> updateCompanyJob(
            @PathVariable Long id,
            @RequestBody Job job,
            Authentication authentication) {

        String email = authentication.getName();

        Job updatedJob = jobService.updateCompanyJob(
                id, job, email);

        return ResponseEntity.ok(updatedJob);
    }

    // Company Delete Own Job

    @DeleteMapping("/company/{id}")
    public ResponseEntity<?> deleteCompanyJob(
            @PathVariable Long id,
            Authentication authentication) {

        String email = authentication.getName();

        jobService.deleteCompanyJob(id, email);

        return ResponseEntity.ok(
            Map.of("message", "Job deleted successfully")
        );
    }
}