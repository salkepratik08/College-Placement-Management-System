package placement_management.controller;

import java.util.Map;
import placement_management.service.Fields;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import placement_management.entity.Admin;
import placement_management.service.AdminService;
import placement_management.security.JwtService;

@RestController
@RequestMapping("/api/admins")
@CrossOrigin("http://localhost:4200")
public class AdminController {

    @Autowired
    private AdminService adminService;

    @Autowired
    private JwtService jwtService;

    @PostMapping("/register")
    public ResponseEntity<?> registerAdmin(
            @RequestBody Admin admin) {

        if (admin.getEmail() == null ||
                admin.getEmail().isBlank()) {

            return ResponseEntity.badRequest().body(
                Map.of("message", "Email is required")
            );
        }

        if (admin.getPassword() == null ||
                admin.getPassword().length() < 8) {

            return ResponseEntity.badRequest().body(
                Map.of("message",
                    "Password must contain at least 8 characters")
            );
        }

        Admin saved = adminService.registerAdmin(admin);
        return ResponseEntity.ok(Map.of("id", saved.getId(),
            "message", "Admin registered successfully"));
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginAdmin(
            @RequestBody Admin admin) {

        admin.setEmail(Fields.normalizeEmail(admin.getEmail()));

        if (admin.getEmail() != null &&
            admin.getPassword() != null &&
            adminService.loginAdmin(
                admin.getEmail(),
                admin.getPassword())) {

            String token = jwtService.generateToken(
                admin.getEmail(), "ADMIN");

            return ResponseEntity.ok(
                Map.of(
                    "message", "Login successful",
                    "token", token,
                    "role", "ADMIN"
                )
            );
        }

        return ResponseEntity.status(401).body(
            Map.of("message", "Invalid email or password")
        );
    }
}