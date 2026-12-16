package com.example.demo.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.example.demo.entity.User;
import com.example.demo.repository.UserRepository;

@Component
public class AdminSeeder implements CommandLineRunner {

    private static final java.util.Set<String> WEAK_PASSWORDS = java.util.Set.of(
            "12345678",
            "123456789",
            "1234567890",
            "admin123",
            "admin@123",
            "password",
            "password123",
            "qwerty",
            "qwerty123");

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminGmail;
    private final String adminPassword;

    public AdminSeeder(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       @Value("${app.admin.gmail:admin@gmail.com}") String adminGmail,
                       @Value("${app.admin.password}") String adminPassword) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminGmail = adminGmail;
        this.adminPassword = adminPassword;
    }

    @Override
    public void run(String... args) {
        String weak = adminPassword == null ? "" : adminPassword.toLowerCase();
        if (adminPassword == null || adminPassword.length() < 10
                || WEAK_PASSWORDS.contains(weak)) {
            throw new IllegalStateException(
                    "ADMIN_PASSWORD is missing or too weak. Use at least 10 characters (not 12345678 / admin123).");
        }
        User admin = userRepository.findByGmailIgnoreCase(adminGmail).orElse(null);

        if (admin == null) {
            admin = new User();
            admin.setFullName("Admin");
            admin.setGmail(adminGmail);
        }

        // Keep the admin password in sync with application.properties
        if (admin.getPassword() == null
                || !passwordEncoder.matches(adminPassword, admin.getPassword())) {
            admin.setPassword(passwordEncoder.encode(adminPassword));
        }

        admin.setRole("ADMIN");
        userRepository.save(admin);
        System.out.println(">>> Admin ready: " + adminGmail);
    }
}