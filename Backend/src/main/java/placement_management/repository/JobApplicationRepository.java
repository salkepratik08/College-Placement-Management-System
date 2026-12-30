package placement_management.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import placement_management.entity.JobApplication;

@Repository
public interface JobApplicationRepository
        extends JpaRepository<JobApplication, Long> {

    List<JobApplication> findByStudentId(Long studentId);

    List<JobApplication> findByJobId(Long jobId);

    List<JobApplication> findByJobIdIn(List<Long> jobIds);

    boolean existsByStudentId(Long studentId);
    boolean existsByJobId(Long jobId);

    boolean existsByStudentIdAndJobId(
            Long studentId, Long jobId);

}