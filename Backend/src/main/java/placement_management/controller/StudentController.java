package placement_management.controller;

import java.util.List;
import java.util.Map;
import placement_management.service.Fields;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import placement_management.entity.Student;
import placement_management.service.StudentService;
import placement_management.security.JwtService;

@RestController
@RequestMapping("/api/students")
@CrossOrigin("http://localhost:4200")
public class StudentController {

    @Autowired
    private StudentService studentService;

    @Autowired
    private JwtService jwtService;

    @PostMapping({"", "/register"})
    public ResponseEntity<?> registerStudent(
            @RequestBody Student student) {

        Student saved = studentService.saveStudent(student);
        return ResponseEntity.ok(Map.of("id", saved.getId(),
            "message", "Student registered successfully"));
    }

    @GetMapping
    public List<Student> getAllStudents() {
        return studentService.getAllStudents();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Student> getStudentById(
            @PathVariable Long id) {

        Student student =
            studentService.getStudentById(id);

        if (student == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(student);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteStudent(
            @PathVariable Long id) {

        studentService.deleteStudent(id);

        return ResponseEntity.ok(
            Map.of("message", "Student deleted successfully")
        );
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginStudent(
            @RequestBody Student student) {

        student.setEmail(Fields.normalizeEmail(student.getEmail()));

        var displayName = studentService.loginStudent(
                student.getEmail(),
                student.getPassword());

        if (displayName.isPresent()) {

            String token = jwtService.generateToken(
                student.getEmail(), "STUDENT");

            return ResponseEntity.ok(
                Map.of(
                    "message", "Login successful",
                    "token", token,
                    "role", "STUDENT",
                    "displayName", displayName.get()
                )
            );
        }

        return ResponseEntity.status(401).body(
            Map.of("message", "Invalid email or password")
        );
    }
}