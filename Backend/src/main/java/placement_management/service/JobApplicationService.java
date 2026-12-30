package placement_management.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import placement_management.entity.JobApplication;
import placement_management.entity.Student;
import placement_management.entity.Company;
import placement_management.entity.Job;

import placement_management.repository.JobApplicationRepository;
import placement_management.repository.StudentRepository;
import placement_management.repository.CompanyRepository;
import placement_management.repository.JobRepository;

@Service
public class JobApplicationService {

    @Autowired
    private JobApplicationRepository jobApplicationRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private JobRepository jobRepository;

    // Existing Methods - Admin

    @Transactional
    public JobApplication saveApplication(
            JobApplication application) {

        Long student = application.getStudentId();
        Long job = application.getJobId();
        if (student == null || job == null) {
            throw new IllegalArgumentException("Student and job are required");
        }
        if (!studentRepository.existsById(student) || !jobRepository.existsById(job)) {
            throw Fields.missing("Student or job");
        }
        if (jobApplicationRepository.existsByStudentIdAndJobId(student, job)) {
            throw Fields.conflict("Already applied for this job");
        }
        application.setId(null);
        application.setStatus("Pending");

        return jobApplicationRepository.save(application);
    }

    public List<JobApplication> getAllApplications() {

        return jobApplicationRepository.findAll();
    }

    public JobApplication getApplicationById(Long id) {

        return jobApplicationRepository.findById(id)
                .orElseThrow(() -> Fields.missing("Application"));
    }

    @Transactional
    public JobApplication updateStatus(Long id, String status) {
        validateStatus(status);
        var application = getApplicationById(id);
        application.setStatus(status);
        return jobApplicationRepository.save(application);
    }

    @Transactional
    public void deleteApplication(Long id) {
        jobApplicationRepository.delete(getApplicationById(id));
    }

    // Find Logged-in Student

    private Student findStudent(String email) {

        return studentRepository.findByEmail(email)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Student not found"));
    }

    // Find Logged-in Company

    private Company findCompany(String email) {

        return companyRepository.findByEmail(email)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Company not found"));
    }

    // Student Apply for Job

    @Transactional
    public JobApplication applyForJob(
            Long jobId, String email) {

        Student student = findStudent(email);

        if (jobId == null ||
                !jobRepository.existsById(jobId)) {

            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Job not found");
        }

        if (jobApplicationRepository
                .existsByStudentIdAndJobId(
                    student.getId(), jobId)) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Already applied for this job");
        }

        JobApplication application =
                new JobApplication();

        application.setStudentId(student.getId());
        application.setJobId(jobId);
        application.setStatus("Pending");

        return jobApplicationRepository.save(
                application);
    }

    // Student View Own Applications

    public List<JobApplication> getStudentApplications(
            String email) {

        Student student = findStudent(email);

        return jobApplicationRepository.findByStudentId(
                student.getId());
    }

    // Company View Own Job Applications

    public List<JobApplication> getCompanyApplications(
            String email) {

        Company company = findCompany(email);

        List<Long> jobIds = jobRepository
                .findByCompanyId(company.getId())
                .stream()
                .map(Job::getId)
                .toList();

        if (jobIds.isEmpty()) {
            return List.of();
        }

        return jobApplicationRepository.findByJobIdIn(
                jobIds);
    }

    // Company Update Application Status

    @Transactional
    public JobApplication updateCompanyApplicationStatus(
            Long applicationId,
            String status,
            String email) {

        Company company = findCompany(email);

        validateStatus(status);

        JobApplication application =
            jobApplicationRepository
                .findById(applicationId)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Application not found"));

        jobRepository.findByIdAndCompanyId(
                application.getJobId(),
                company.getId())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Application not found"));

        application.setStatus(status);

        return jobApplicationRepository.save(
                application);
    }

    // Validate Application Status

    private void validateStatus(String status) {

        if (!"Pending".equals(status) &&
            !"Selected".equals(status) &&
            !"Rejected".equals(status)) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid application status");
        }
    }
}