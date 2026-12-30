package placement_management.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import placement_management.entity.Job;
import placement_management.entity.Company;
import placement_management.repository.JobRepository;
import placement_management.repository.CompanyRepository;

@Service
public class JobService {

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private placement_management.repository.JobApplicationRepository applications;

    private void remove(Job job) {
        if (applications.existsByJobId(job.getId())) {
            throw Fields.conflict("Job has existing applications");
        }
        jobRepository.delete(job);
    }

    @Transactional
    public Job saveJob(Job job) {
        Fields.checkJob(job);
        if (job.getId() != null || job.getCompanyId() == null) {
            throw new IllegalArgumentException("New job requires a company");
        }
        var owner = companyRepository.findById(job.getCompanyId())
            .orElseThrow(() -> Fields.missing("Company"));
        job.setCompanyName(owner.getCompanyName());
        return jobRepository.save(job);
    }

    public List<Job> getAllJobs() {
        return jobRepository.findAll();
    }

    public Job getJobById(Long id) {
        return jobRepository.findById(id).orElseThrow(() -> Fields.missing("Job"));
    }

    @Transactional
    public void deleteJob(Long id) {
        remove(getJobById(id));
    }

    // Find Company using authenticated email

    private Company findCompany(String email) {

        return companyRepository.findByEmail(email)
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Company not found"));
    }

    // Create Job for logged-in Company

    @Transactional
    public Job createCompanyJob(Job job, String email) {

        Company company = findCompany(email);

        Fields.checkJob(job);
        job.setId(null);
        job.setCompanyId(company.getId());
        job.setCompanyName(company.getCompanyName());

        return jobRepository.save(job);
    }

    // Get logged-in Company's Jobs

    public List<Job> getCompanyJobs(String email) {

        Company company = findCompany(email);

        return jobRepository.findByCompanyId(
                company.getId());
    }

    // Check Job Ownership

    private Job findOwnedJob(Long id, String email) {

        Company company = findCompany(email);

        return jobRepository.findByIdAndCompanyId(
                id, company.getId())
            .orElseThrow(() ->
                new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Job not found"));
    }

    // Update Company's own Job

    @Transactional
    public Job updateCompanyJob(
            Long id, Job updatedJob, String email) {

        Job job = findOwnedJob(id, email);

        Fields.checkJob(updatedJob);
        job.setJobTitle(updatedJob.getJobTitle());
        job.setLocation(updatedJob.getLocation());
        job.setDescription(updatedJob.getDescription());
        job.setRequiredSkills(updatedJob.getRequiredSkills());
        job.setSalary(updatedJob.getSalary());
        job.setEligibility(updatedJob.getEligibility());

        return jobRepository.save(job);
    }

    // Delete Company's own Job

    @Transactional
    public void deleteCompanyJob(Long id, String email) {

        Job job = findOwnedJob(id, email);

        remove(job);
    }
}