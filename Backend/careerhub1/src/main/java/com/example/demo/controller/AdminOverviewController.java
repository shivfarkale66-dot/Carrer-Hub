package com.example.demo.controller;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.entity.Interview;
import com.example.demo.entity.JobApplication;
import com.example.demo.entity.User;
import com.example.demo.repository.InterviewRepository;
import com.example.demo.repository.JobApplicationRepository;
import com.example.demo.repository.UserRepository;

// Numbers for the admin Interview Management page:
// how many candidates logged in, how many applied to a job, and which confirmed applications
// are waiting for an interview.
// /api/admin/** is already limited to ADMIN in SecurityConfig.
@RestController
@RequestMapping("/api/admin/candidates")
public class AdminOverviewController {

    // a confirmed application that has no interview yet
    public record ReadyItem(
            Long applicationId,
            Long userId,
            String fullName,
            String email,
            Long jobId,
            String jobTitle,
            String companyName,
            String jobType,
            String workMode,
            String status,
            LocalDateTime appliedAt) {}

    public record LoginItem(Long userId, String fullName, String email, LocalDateTime lastLoginAt) {}

    public record Overview(
            long registered,
            long loggedIn,
            long applied,
            long notApplied,
            List<LoginItem> recentLogins,
            List<ReadyItem> ready) {}

    // the admin pressed "Confirm" on the Applications page ("interview" is the older name of the same step)
    private static final List<String> READY = List.of("confirmed", "interview");

    private final UserRepository users;
    private final JobApplicationRepository applications;
    private final InterviewRepository interviews;

    public AdminOverviewController(UserRepository users,
                                   JobApplicationRepository applications,
                                   InterviewRepository interviews) {
        this.users = users;
        this.applications = applications;
        this.interviews = interviews;
    }

    private static String key(Long userId, String title, String company) {
        return userId + "|" + (title == null ? "" : title.trim().toLowerCase())
                + "|" + (company == null ? "" : company.trim().toLowerCase());
    }

    // GET /api/admin/candidates/overview
    @GetMapping("/overview")
    public Overview overview() {
        List<User> candidates = users.findAll().stream()
                .filter(u -> "USER".equals(String.valueOf(u.getRole()).replace("ROLE_", "").toUpperCase()))
                .toList();
        long loggedIn = candidates.stream().filter(u -> u.getLastLoginAt() != null).count();

        List<LoginItem> recent = candidates.stream()
                .filter(u -> u.getLastLoginAt() != null)
                .sorted(Comparator.comparing(User::getLastLoginAt).reversed())
                .limit(6)
                .map(u -> new LoginItem(u.getId(), u.getFullName(), u.getGmail(), u.getLastLoginAt()))
                .toList();

        List<JobApplication> apps = applications.findAllByOrderByAppliedAtDesc();
        Set<Long> applicants = apps.stream()
                .filter(a -> !"cancelled".equalsIgnoreCase(a.getStatus()))
                .map(a -> a.getUser().getId())
                .collect(Collectors.toSet());
        long applied = candidates.stream().filter(u -> applicants.contains(u.getId())).count();

        // interviews that already exist (same candidate, job and company)
        Set<String> booked = interviews.findAll().stream()
                .filter(iv -> iv.getStatus() != Interview.Status.CANCELLED)
                .map(iv -> key(iv.getUser().getId(), iv.getJobTitle(), iv.getCompanyName()))
                .collect(Collectors.toSet());

        List<ReadyItem> ready = apps.stream()
                .filter(a -> a.getStatus() != null && READY.contains(a.getStatus().trim().toLowerCase()))
                .filter(a -> !booked.contains(
                        key(a.getUser().getId(), a.getJob().getTitle(), a.getJob().getCompany().getName())))
                .map(a -> new ReadyItem(
                        a.getId(),
                        a.getUser().getId(),
                        a.getFullName() != null ? a.getFullName() : a.getUser().getFullName(),
                        a.getEmail() != null ? a.getEmail() : a.getUser().getGmail(),
                        a.getJob().getId(),
                        a.getJob().getTitle(),
                        a.getJob().getCompany().getName(),
                        a.getJob().getJobType(),
                        a.getJob().getWorkMode(),
                        a.getStatus(),
                        a.getAppliedAt()))
                .toList();

        return new Overview(candidates.size(), loggedIn, applied, candidates.size() - applied, recent, ready);
    }
}