package com.example.demo.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.entity.TrackedJob;
import com.example.demo.entity.User;
import com.example.demo.repository.TrackedJobRepository;
import com.example.demo.repository.UserRepository;

// Job Tracker: jobs a candidate saved or applied to on other sites (live jobs).
//   GET    /api/tracker            -> my tracked jobs
//   POST   /api/tracker            -> save a job, or change its status (one row per job)
//   PUT    /api/tracker/5          -> move job 5 to another status
//   DELETE /api/tracker/5          -> remove job 5
// Every call works only on the logged in candidate's own rows.
@RestController
@RequestMapping("/api/tracker")
public class TrackerController {

    private static final Set<String> STATUSES = Set.of("SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED");
    private static final int MAX_PER_USER = 300;

    public record TrackRequest(String externalId, String title, String company, String location,
                               String salary, String url, String status) {}

    public record StatusRequest(String status) {}

    public record TrackedDto(Long id, String externalId, String title, String company, String location,
                             String salary, String url, String status,
                             LocalDateTime createdAt, LocalDateTime updatedAt) {
        static TrackedDto from(TrackedJob t) {
            return new TrackedDto(t.getId(), t.getExternalId(), t.getTitle(), t.getCompany(), t.getLocation(),
                    t.getSalary(), t.getUrl(), t.getStatus(), t.getCreatedAt(), t.getUpdatedAt());
        }
    }

    private final UserRepository users;
    private final TrackedJobRepository tracked;

    public TrackerController(UserRepository users, TrackedJobRepository tracked) {
        this.users = users;
        this.tracked = tracked;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");
        List<TrackedDto> out = tracked.findByUserIdOrderByUpdatedAtDesc(u.getId()).stream().map(TrackedDto::from).toList();
        return ResponseEntity.ok(out);
    }

    @PostMapping
    public ResponseEntity<?> track(@RequestBody TrackRequest r, Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");

        String status = r.status() == null ? "SAVED" : r.status().trim().toUpperCase();
        String externalId = clip(r.externalId(), 80);
        String title = clip(r.title(), 200);
        if (!STATUSES.contains(status)) return msg(HttpStatus.BAD_REQUEST, "Unknown status.");
        if (externalId.isEmpty() || title.isEmpty()) return msg(HttpStatus.BAD_REQUEST, "Job id and title are required.");

        TrackedJob t = tracked.findByUserIdAndExternalId(u.getId(), externalId).orElse(null);
        if (t == null) {
            if (tracked.countByUserId(u.getId()) >= MAX_PER_USER) {
                return msg(HttpStatus.BAD_REQUEST, "Your tracker is full. Remove some old jobs first.");
            }
            t = new TrackedJob();
            t.setUser(u);
            t.setExternalId(externalId);
        }
        t.setTitle(title);
        t.setCompany(clip(r.company(), 200));
        t.setLocation(clip(r.location(), 200));
        t.setSalary(clip(r.salary(), 80));
        t.setUrl(safeUrl(r.url()));
        t.setStatus(status);
        t.setUpdatedAt(LocalDateTime.now());
        return ResponseEntity.ok(TrackedDto.from(tracked.save(t)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> setStatus(@PathVariable Long id, @RequestBody StatusRequest r, Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");
        String status = r.status() == null ? "" : r.status().trim().toUpperCase();
        if (!STATUSES.contains(status)) return msg(HttpStatus.BAD_REQUEST, "Unknown status.");

        TrackedJob t = tracked.findByIdAndUserId(id, u.getId()).orElse(null);
        if (t == null) return msg(HttpStatus.NOT_FOUND, "Job not found.");
        t.setStatus(status);
        t.setUpdatedAt(LocalDateTime.now());
        return ResponseEntity.ok(TrackedDto.from(tracked.save(t)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> remove(@PathVariable Long id, Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");
        TrackedJob t = tracked.findByIdAndUserId(id, u.getId()).orElse(null);
        if (t == null) return msg(HttpStatus.NOT_FOUND, "Job not found.");
        tracked.delete(t);
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    // ---------- helpers ----------

    private Optional<User> me(Authentication auth) {
        if (auth == null || auth.getName() == null) return Optional.empty();
        return users.findByGmailIgnoreCase(auth.getName());
    }

    private static ResponseEntity<?> msg(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }

    private static String clip(String s, int max) {
        String t = s == null ? "" : s.trim();
        return t.length() > max ? t.substring(0, max) : t;
    }

    // only real web links are stored
    private static String safeUrl(String u) {
        String t = clip(u, 1000);
        return (t.startsWith("https://") || t.startsWith("http://")) ? t : "";
    }
}