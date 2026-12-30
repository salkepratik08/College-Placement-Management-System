package placement_management.service;

import java.util.List;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import placement_management.entity.Admin;
import placement_management.repository.AdminRepository;

@Service
public class AdminService {

    @Autowired
    private AdminRepository adminRepository;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    @Transactional
    public Admin registerAdmin(Admin admin) {
        if (admin.getId() != null) {
            throw new IllegalArgumentException("Registration cannot contain an ID");
        }
        admin.setName(Fields.required(admin.getName(), "Name"));
        admin.setEmail(Fields.registration(admin.getEmail(), admin.getPassword()));
        if (adminRepository.existsByEmail(admin.getEmail())) {
            throw Fields.conflict("Email already registered");
        }
        admin.setPassword(
            passwordEncoder.encode(admin.getPassword())
        );

        return adminRepository.save(admin);
    }

    public List<Admin> getAllAdmins() {
        return adminRepository.findAll();
    }

    public boolean loginAdmin(String email, String password) {

        return adminRepository.findByEmail(email)
            .filter(admin -> admin.getPassword() != null && password != null)
            .map(admin -> passwordEncoder.matches(
                password, admin.getPassword()))
            .orElse(false);
    }
}