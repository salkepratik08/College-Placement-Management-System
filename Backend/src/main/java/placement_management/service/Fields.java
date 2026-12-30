package placement_management.service;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import placement_management.entity.Job;

public final class Fields {
    private Fields() {}
    private static final Pattern EMAIL = Pattern.compile(
        "^[^\\s@]+@[^\\s@.]+(?:\\.[^\\s@.]+)+$");

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
    }

    static String required(String value, String label) {
        if (value == null || value.isBlank() || value.strip().length() > 255) {
            throw new IllegalArgumentException(label + " is required (maximum 255 characters)");
        }
        return value.strip();
    }

    static String registration(String email, String password) {
        String normalized = required(normalizeEmail(email), "Email");
        if (!EMAIL.matcher(normalized).matches()) {
            throw new IllegalArgumentException("Enter a valid email address");
        }
        if (password == null || password.isBlank() || password.length() < 8 ||
                password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Use at least 8 characters and at most 72 UTF-8 bytes");
        }
        return normalized;
    }

    static void checkJob(Job job) {
        job.setJobTitle(required(job.getJobTitle(), "Job title"));
        job.setLocation(required(job.getLocation(), "Location"));
        job.setDescription(required(job.getDescription(), "Description"));
        job.setRequiredSkills(required(job.getRequiredSkills(), "Required skills"));
        job.setSalary(required(job.getSalary(), "Salary"));
        job.setEligibility(required(job.getEligibility(), "Eligibility"));
    }

    static ResponseStatusException missing(String type) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, type + " not found");
    }

    static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
