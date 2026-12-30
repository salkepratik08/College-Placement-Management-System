package placement_management.controller;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiErrors {
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<?> status(ResponseStatusException ex) {
        String reason = ex.getReason();
        return ResponseEntity.status(ex.getStatusCode())
            .body(Map.of("message", reason == null ? "Request failed" : reason));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<?> invalid() {
        return ResponseEntity.badRequest().body(Map.of("message", "Invalid or missing fields"));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<?> conflict() {
        return ResponseEntity.status(409).body(Map.of("message",
            "Change conflicts with an existing record or dependency"));
    }
}
