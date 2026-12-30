package placement_management.service;

import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import placement_management.entity.Student;
import placement_management.repository.StudentRepository;

@Service
public class StudentService {

    @Autowired
    private StudentRepository studentRepository;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    @Transactional
    public Student saveStudent(Student student) {
        if (student.getId() != null) {
            throw new IllegalArgumentException("Registration cannot contain an ID");
        }
        student.setName(Fields.required(student.getName(), "Name"));
        student.setEmail(Fields.registration(student.getEmail(), student.getPassword()));
        if (studentRepository.existsByEmail(student.getEmail())) {
            throw Fields.conflict("Email already registered");
        }
        student.setPassword(
            passwordEncoder.encode(student.getPassword())
        );

        return studentRepository.save(student);
    }

    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    public Student getStudentById(Long id) {
        return studentRepository.findById(id).orElse(null);
    }

    @Autowired
    private placement_management.repository.JobApplicationRepository dependencies;

    @Transactional
    public void deleteStudent(Long id) {
        Student record = studentRepository.findById(id)
            .orElseThrow(() -> Fields.missing("Student"));
        if (dependencies.existsByStudentId(id)) {
            throw Fields.conflict("Student has existing applications");
        }
        studentRepository.delete(record);
    }

    public Optional<String> loginStudent(String email, String password) {

        if (email == null || password == null) {
            return Optional.empty();
        }

        return studentRepository.findByEmail(email)
            .filter(student -> student.getPassword() != null)
            .filter(student -> passwordEncoder.matches(
                password, student.getPassword()))
            .map(student -> java.util.Objects.toString(student.getName(), ""));
    }
}