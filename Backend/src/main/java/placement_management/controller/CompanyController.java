package placement_management.controller;

import java.util.List;
import java.util.Map;
import placement_management.service.Fields;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import placement_management.entity.Company;
import placement_management.service.CompanyService;
import placement_management.security.JwtService;

@RestController
@RequestMapping("/api/companies")
@CrossOrigin("http://localhost:4200")
public class CompanyController {

    @Autowired
    private CompanyService companyService;

    @Autowired
    private JwtService jwtService;

    @PostMapping({"", "/register"})
    public ResponseEntity<?> registerCompany(
            @RequestBody Company company) {

        Company saved = companyService.saveCompany(company);
        return ResponseEntity.ok(Map.of("id", saved.getId(),
            "message", "Company registered successfully"));
    }

    @GetMapping
    public List<Company> getAllCompanies() {
        return companyService.getAllCompanies();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Company> getCompanyById(
            @PathVariable Long id) {

        Company company =
            companyService.getCompanyById(id);

        if (company == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(company);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCompany(
            @PathVariable Long id) {

        companyService.deleteCompany(id);

        return ResponseEntity.ok(
            Map.of("message", "Company deleted successfully")
        );
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginCompany(
            @RequestBody Company company) {

        company.setEmail(Fields.normalizeEmail(company.getEmail()));

        var displayName = companyService.loginCompany(
                company.getEmail(),
                company.getPassword());

        if (displayName.isPresent()) {

            String token = jwtService.generateToken(
                company.getEmail(), "COMPANY");

            return ResponseEntity.ok(
                Map.of(
                    "message", "Login successful",
                    "token", token,
                    "role", "COMPANY",
                    "displayName", displayName.get()
                )
            );
        }

        return ResponseEntity.status(401).body(
            Map.of("message", "Invalid email or password")
        );
    }
}