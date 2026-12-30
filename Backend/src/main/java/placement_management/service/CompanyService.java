package placement_management.service;

import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import placement_management.entity.Company;
import placement_management.repository.CompanyRepository;

@Service
public class CompanyService {

    @Autowired
    private CompanyRepository companyRepository;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    @Transactional
    public Company saveCompany(Company company) {
        if (company.getId() != null) {
            throw new IllegalArgumentException("Registration cannot contain an ID");
        }
        company.setCompanyName(Fields.required(company.getCompanyName(), "Name"));
        company.setEmail(Fields.registration(company.getEmail(), company.getPassword()));
        if (companyRepository.existsByEmail(company.getEmail())) {
            throw Fields.conflict("Email already registered");
        }
        company.setPassword(
            passwordEncoder.encode(company.getPassword())
        );

        return companyRepository.save(company);
    }

    public List<Company> getAllCompanies() {
        return companyRepository.findAll();
    }

    public Company getCompanyById(Long id) {
        return companyRepository.findById(id)
                .orElse(null);
    }

    @Autowired
    private placement_management.repository.JobRepository dependencies;

    @Transactional
    public void deleteCompany(Long id) {
        Company record = companyRepository.findById(id)
            .orElseThrow(() -> Fields.missing("Company"));
        if (dependencies.existsByCompanyId(id)) {
            throw Fields.conflict("Company has existing jobs");
        }
        companyRepository.delete(record);
    }

    public Optional<String> loginCompany(
            String email, String password) {

        if (email == null || password == null) {
            return Optional.empty();
        }

        return companyRepository.findByEmail(email)
            .filter(company -> company.getPassword() != null)
            .filter(company -> passwordEncoder.matches(
                password, company.getPassword()))
            .map(company -> java.util.Objects.toString(company.getCompanyName(), ""));
    }
}