package placement_management;

import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import placement_management.controller.CompanyController;
import placement_management.controller.StudentController;
import placement_management.entity.Company;
import placement_management.entity.Student;
import placement_management.repository.CompanyRepository;
import placement_management.repository.StudentRepository;
import placement_management.security.JwtService;
import placement_management.service.CompanyService;
import placement_management.service.StudentService;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class LoginDisplayNameTest {
    private final String email = UUID.randomUUID() + "@example.org";
    private final String password = UUID.randomUUID().toString();
    private final String storedName = UUID.randomUUID().toString();
    private final String issued = UUID.randomUUID().toString();
    private final JwtService jwt = mock(JwtService.class);

    private void check(ResponseEntity<?> response, String role, String expectedName) {
        assertEquals(200, response.getStatusCode().value());
        Map<?, ?> body = assertInstanceOf(Map.class, response.getBody());
        assertEquals(Set.of("message", "role", "token", "displayName"), body.keySet());
        assertEquals("Login successful", body.get("message"));
        assertEquals(role, body.get("role"));
        assertTrue(issued.equals(body.get("token")));
        assertEquals(expectedName, body.get("displayName"));
    }

    private void rejected(ResponseEntity<?> response) {
        assertEquals(401, response.getStatusCode().value());
        assertEquals(Set.of("message"), assertInstanceOf(Map.class, response.getBody()).keySet());
        verifyNoInteractions(jwt);
    }

    @Test
    void studentUsesOnlyVerifiedRecord() {
        var repo = mock(StudentRepository.class);
        var service = new StudentService();
        var controller = new StudentController();
        ReflectionTestUtils.setField(service, "studentRepository", repo);
        ReflectionTestUtils.setField(controller, "studentService", service);
        ReflectionTestUtils.setField(controller, "jwtService", jwt);
        var stored = new Student();
        stored.setEmail(email);
        stored.setName(storedName);
        stored.setPassword(new BCryptPasswordEncoder().encode(password));
        when(repo.findByEmail(email)).thenReturn(Optional.of(stored));
        var request = new Student();
        request.setEmail(email);
        request.setName(UUID.randomUUID().toString());
        request.setPassword(UUID.randomUUID().toString());
        rejected(controller.loginStudent(request));

        when(jwt.generateToken(email, "STUDENT")).thenReturn(issued);
        request.setPassword(password);
        check(controller.loginStudent(request), "STUDENT", storedName);
        stored.setName(null);
        check(controller.loginStudent(request), "STUDENT", "");
    }

    @Test
    void companyUsesOnlyVerifiedRecord() {
        var repo = mock(CompanyRepository.class);
        var service = new CompanyService();
        var controller = new CompanyController();
        ReflectionTestUtils.setField(service, "companyRepository", repo);
        ReflectionTestUtils.setField(controller, "companyService", service);
        ReflectionTestUtils.setField(controller, "jwtService", jwt);
        var stored = new Company();
        stored.setEmail(email);
        stored.setCompanyName(storedName);
        stored.setPassword(new BCryptPasswordEncoder().encode(password));
        when(repo.findByEmail(email)).thenReturn(Optional.of(stored));
        var request = new Company();
        request.setEmail(email);
        request.setCompanyName(UUID.randomUUID().toString());
        request.setPassword(UUID.randomUUID().toString());
        rejected(controller.loginCompany(request));

        when(jwt.generateToken(email, "COMPANY")).thenReturn(issued);
        request.setPassword(password);
        check(controller.loginCompany(request), "COMPANY", storedName);
        stored.setCompanyName(null);
        check(controller.loginCompany(request), "COMPANY", "");
    }
}