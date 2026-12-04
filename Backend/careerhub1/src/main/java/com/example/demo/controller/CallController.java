package com.example.demo.controller;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.example.demo.entity.Interview;
import com.example.demo.repository.InterviewRepository;

// Signalling for the in-app interview call (WebRTC).
// The video and audio go directly between the two browsers. This controller only passes the
// small "offer / answer / candidate" messages between the recruiter and the candidate.
// Messages are kept in memory (nothing is saved in the database).
//
// SecurityConfig already protects /api/interviews/** with .authenticated(), so no change is needed there.
// Who may use a room:
//   - an ADMIN (the recruiter)
//   - the candidate the interview was scheduled for
@RestController
@RequestMapping("/api/interviews/{id}/call")
public class CallController {

    public record SignalRequest(String type, String sid, String to, String data) {}

    public record SignalMessage(long id, String from, String type, String sid, String to, String data) {}

    public record ChatRequest(String text) {}

    // one line of the chat inside the call (from = "recruiter" or "candidate", at = time in ms)
    public record ChatLine(long id, String from, String name, String text, long at) {}

    public record CallInfo(
            Long id,
            String role,            // "recruiter" or "candidate"
            String jobTitle,
            String companyName,
            String mode,            // VIDEO or AUDIO
            LocalDateTime scheduledAt,
            Integer durationMinutes,
            String candidateName,
            String otherName,
            boolean canJoin,
            String reason) {}

    private record Access(Interview interview, String role) {}

    private static final class CallException extends RuntimeException {
        private final HttpStatus status;

        CallException(HttpStatus status, String message) {
            super(message);
            this.status = status;
        }
    }

    private static final class Room {
        private final AtomicLong seq = new AtomicLong();
        private final AtomicLong chatSeq = new AtomicLong();
        private final List<ChatLine> chat = new ArrayList<>();
        private final List<SignalMessage> messages = new ArrayList<>();
        private volatile long touched = System.currentTimeMillis();
    }

    private static final List<String> TYPES = List.of("join", "offer", "answer", "candidate", "leave");
    private static final int MAX_DATA = 30_000;
    private static final int MAX_MESSAGES = 600;
    private static final int MAX_CHAT_TEXT = 500;
    private static final int MAX_CHAT_LINES = 300;
    private static final DateTimeFormatter WHEN =
            DateTimeFormatter.ofPattern("d MMM yyyy, h:mm a", Locale.ENGLISH);

    private final InterviewRepository interviews;
    private final ConcurrentHashMap<Long, Room> rooms = new ConcurrentHashMap<>();

    public CallController(InterviewRepository interviews) {
        this.interviews = interviews;
    }

    @ExceptionHandler(CallException.class)
    public ResponseEntity<?> onError(CallException e) {
        return ResponseEntity.status(e.status).body(Map.of("message", e.getMessage()));
    }

    // ---------- helpers ----------
    private Access access(Long id, Authentication auth) {
        Interview iv = interviews.findById(id)
                .orElseThrow(() -> new CallException(HttpStatus.NOT_FOUND, "Interview not found."));
        boolean admin = auth.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()) || "ADMIN".equals(a.getAuthority()));
        if (admin) return new Access(iv, "recruiter");
        if (iv.getUser().getGmail().equalsIgnoreCase(auth.getName())) return new Access(iv, "candidate");
        // do not reveal that the interview exists
        throw new CallException(HttpStatus.NOT_FOUND, "Interview not found.");
    }

    // null = the call may be joined now, otherwise the reason why not
    private String blockReason(Interview iv) {
        if (iv.getStatus() == Interview.Status.CANCELLED) return "This interview was cancelled.";
        if (iv.getStatus() == Interview.Status.COMPLETED) return "This interview is already completed.";
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime start = iv.getScheduledAt();
        int minutes = iv.getDurationMinutes() == null ? 30 : iv.getDurationMinutes();
        if (now.isBefore(start.minusMinutes(15))) {
            return "The call opens 15 minutes before the start time (" + start.format(WHEN) + ").";
        }
        if (now.isAfter(start.plusMinutes(minutes + 60L))) {
            return "The time for this interview is over.";
        }
        return null;
    }

    private Room room(Long id) {
        return rooms.computeIfAbsent(id, k -> new Room());
    }

    private void cleanup() {
        long cutoff = System.currentTimeMillis() - 3L * 60 * 60 * 1000;
        rooms.values().removeIf(r -> r.touched < cutoff);
    }

    // ---------- endpoints ----------

    // GET /api/interviews/5/call   -> who am I in this call, and can I join now?
    @GetMapping
    public CallInfo info(@PathVariable Long id, Authentication auth) {
        Access a = access(id, auth);
        Interview iv = a.interview();
        String reason = blockReason(iv);
        String candidate = iv.getUser().getFullName();
        return new CallInfo(
                iv.getId(),
                a.role(),
                iv.getJobTitle(),
                iv.getCompanyName(),
                iv.getMode() == null ? "VIDEO" : iv.getMode().name(),
                iv.getScheduledAt(),
                iv.getDurationMinutes(),
                candidate,
                "recruiter".equals(a.role()) ? candidate : "Recruiter",
                reason == null,
                reason);
    }

    // POST /api/interviews/5/call/signal
    @PostMapping("/signal")
    public ResponseEntity<?> send(@PathVariable Long id, @RequestBody SignalRequest r, Authentication auth) {
        Access a = access(id, auth);

        String type = r.type() == null ? "" : r.type().trim();
        if (!TYPES.contains(type)) throw new CallException(HttpStatus.BAD_REQUEST, "Unknown message type.");
        if (r.sid() == null || r.sid().isBlank() || r.sid().length() > 100) {
            throw new CallException(HttpStatus.BAD_REQUEST, "Session id is required.");
        }
        if (r.data() != null && r.data().length() > MAX_DATA) {
            throw new CallException(HttpStatus.BAD_REQUEST, "Message is too large.");
        }
        if ("join".equals(type)) {
            String reason = blockReason(a.interview());
            if (reason != null) throw new CallException(HttpStatus.CONFLICT, reason);
            cleanup();
        }

        Room room = room(id);
        synchronized (room) {
            if ("join".equals(type)) {
                // a new join replaces everything this person sent before
                room.messages.removeIf(m -> m.from().equals(a.role()));
            } else if ("leave".equals(type)) {
                // only the session that is leaving
                room.messages.removeIf(m -> m.from().equals(a.role()) && m.sid().equals(r.sid()));
            }
            if (room.messages.size() >= MAX_MESSAGES) {
                room.messages.subList(0, 100).clear();
            }
            room.messages.add(new SignalMessage(
                    room.seq.incrementAndGet(), a.role(), type, r.sid(),
                    r.to() == null || r.to().isBlank() ? null : r.to(), r.data()));
            room.touched = System.currentTimeMillis();
        }
        return ResponseEntity.ok(Map.of("ok", true));
    }

    // GET /api/interviews/5/call/signal?after=12  -> new messages from the OTHER person
    @GetMapping("/signal")
    public ResponseEntity<?> poll(@PathVariable Long id,
                                  @RequestParam(defaultValue = "0") long after,
                                  Authentication auth) {
        Access a = access(id, auth);
        Room room = rooms.get(id);
        if (room == null) return ResponseEntity.ok(List.of());
        synchronized (room) {
            room.touched = System.currentTimeMillis();
            List<SignalMessage> out = room.messages.stream()
                    .filter(m -> m.id() > after && !m.from().equals(a.role()))
                    .toList();
            return ResponseEntity.ok(out);
        }
    }

    // ---------- chat inside the call (kept in memory, like the signalling) ----------

    // POST /api/interviews/5/call/chat   { "text": "Hello" }
    @PostMapping("/chat")
    public ResponseEntity<?> sendChat(@PathVariable Long id, @RequestBody ChatRequest r, Authentication auth) {
        Access a = access(id, auth);
        if (a.interview().getStatus() == Interview.Status.CANCELLED) {
            throw new CallException(HttpStatus.CONFLICT, "This interview was cancelled.");
        }
        String text = r.text() == null ? "" : r.text().trim();
        if (text.isEmpty()) throw new CallException(HttpStatus.BAD_REQUEST, "Please write a message.");
        if (text.length() > MAX_CHAT_TEXT) {
            throw new CallException(HttpStatus.BAD_REQUEST,
                    "Message is too long (maximum " + MAX_CHAT_TEXT + " characters).");
        }
        String name = "recruiter".equals(a.role()) ? "Interviewer" : a.interview().getUser().getFullName();

        Room room = room(id);
        ChatLine line;
        synchronized (room) {
            line = new ChatLine(room.chatSeq.incrementAndGet(), a.role(), name, text, System.currentTimeMillis());
            if (room.chat.size() >= MAX_CHAT_LINES) room.chat.subList(0, 50).clear();
            room.chat.add(line);
            room.touched = System.currentTimeMillis();
        }
        return ResponseEntity.ok(line);
    }

    // GET /api/interviews/5/call/chat?after=7  -> chat lines newer than 7 (the sender's own lines too)
    @GetMapping("/chat")
    public ResponseEntity<?> readChat(@PathVariable Long id,
                                      @RequestParam(defaultValue = "0") long after,
                                      Authentication auth) {
        access(id, auth);
        Room room = rooms.get(id);
        if (room == null) return ResponseEntity.ok(List.of());
        synchronized (room) {
            room.touched = System.currentTimeMillis();
            return ResponseEntity.ok(room.chat.stream().filter(l -> l.id() > after).toList());
        }
    }
}