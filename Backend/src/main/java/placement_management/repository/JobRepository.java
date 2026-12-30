package placement_management.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import placement_management.entity.Job;

@Repository
public interface JobRepository
        extends JpaRepository<Job, Long> {

    boolean existsByCompanyId(Long companyId);

    List<Job> findByCompanyId(Long companyId);

    Optional<Job> findByIdAndCompanyId(
            Long id, Long companyId);

}