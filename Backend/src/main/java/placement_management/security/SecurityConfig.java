package placement_management.security;

import java.util.List;
import jakarta.servlet.DispatcherType;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

import org.springframework.security.web.SecurityFilterChain;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http

            .csrf(csrf -> csrf.disable())

            .cors(cors -> cors.configurationSource(
                    corsConfigurationSource()))

            .sessionManagement(session -> session
                .sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS))

            .authorizeHttpRequests(auth -> auth
            		
            .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
            		

                // Public Login and Registration APIs

                .requestMatchers(HttpMethod.POST,
                    "/api/admins/login",
                    "/api/students/login",
                    "/api/students/register",
                    "/api/companies/login",
                    "/api/companies/register"
                ).permitAll()

                // Student Application APIs

                .requestMatchers(
                    "/api/applications/student",
                    "/api/applications/student/**"
                ).hasRole("STUDENT")

                // Company Application APIs

                .requestMatchers(
                    "/api/applications/company",
                    "/api/applications/company/**"
                ).hasRole("COMPANY")

                // Company Job Management APIs

                .requestMatchers(
                    "/api/jobs/company",
                    "/api/jobs/company/**"
                ).hasRole("COMPANY")

                // Admin Management APIs

                .requestMatchers(
                    "/api/admins",
                    "/api/admins/**"
                ).hasRole("ADMIN")

                // Student Management - Admin Only

                .requestMatchers(
                    "/api/students",
                    "/api/students/**"
                ).hasRole("ADMIN")

                // Company Management - Admin Only

                .requestMatchers(
                    "/api/companies",
                    "/api/companies/**"
                ).hasRole("ADMIN")

                // View Jobs - All Three Roles

                .requestMatchers(HttpMethod.GET,
                    "/api/jobs",
                    "/api/jobs/**"
                ).hasAnyRole(
                    "ADMIN", "STUDENT", "COMPANY")

                // Other Job Management - Admin Only

                .requestMatchers(
                    "/api/jobs",
                    "/api/jobs/**"
                ).hasRole("ADMIN")

                // Other Application APIs - Admin Only

                .requestMatchers(
                    "/api/applications",
                    "/api/applications/**"
                ).hasRole("ADMIN")

                // Block Unknown Requests

                .anyRequest().denyAll()
            )

            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.jwtAuthenticationConverter(
                    jwtAuthenticationConverter())));

        return http.build();
    }

    // JWT Role Configuration

    @Bean
    public JwtAuthenticationConverter
            jwtAuthenticationConverter() {

        JwtGrantedAuthoritiesConverter converter =
                new JwtGrantedAuthoritiesConverter();

        converter.setAuthoritiesClaimName("role");

        converter.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter jwtConverter =
                new JwtAuthenticationConverter();

        jwtConverter.setJwtGrantedAuthoritiesConverter(
                converter);

        return jwtConverter;
    }

    // Angular CORS Configuration

    @Bean
    public CorsConfigurationSource
            corsConfigurationSource() {

        CorsConfiguration config =
                new CorsConfiguration();

        config.setAllowedOrigins(
                List.of("http://localhost:4200"));

        config.setAllowedMethods(
                List.of("GET", "POST", "PUT",
                        "DELETE", "OPTIONS"));

        config.setAllowedHeaders(
                List.of("Authorization", "Content-Type"));

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", config);

        return source;
    }
}