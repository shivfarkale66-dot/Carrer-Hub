package com.example.demo.controller;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.entity.TestAttempt;
import com.example.demo.entity.TestQuestion;
import com.example.demo.entity.User;
import com.example.demo.repository.TestAttemptRepository;
import com.example.demo.repository.TestQuestionRepository;
import com.example.demo.repository.UserRepository;

// Online skill tests (MCQ). The server picks the questions, runs the clock and marks the answers,
// so the correct answers are never sent to the browser before the test is submitted.
//
//   GET  /api/tests                        -> the 4 tests with my best score
//   POST /api/tests/java/start             -> start (or continue) a test, returns 10 questions
//   POST /api/tests/attempts/12/submit     -> { "answers": { "4": 2, "9": 0 } }  -> result
//   GET  /api/tests/attempts               -> my finished tests
//   GET  /api/tests/attempts/12            -> result with answers and explanations
@RestController
@RequestMapping("/api/tests")
public class TestController {

    private static final Map<String, String> TITLES = new LinkedHashMap<>();
    static {
        TITLES.put("JAVA", "Java");
        TITLES.put("PYTHON", "Python");
        TITLES.put("CPP", "C++");
        TITLES.put("SQL", "SQL");
    }

    private static final int PER_TEST = 10;
    private static final int MINUTES = 15;
    private static final int PASS_PERCENT = 60;
    private static final int GRACE_SEC = 60; // network delay allowed when submitting

    public record SubmitRequest(Map<String, Integer> answers) {}

    private final UserRepository users;
    private final TestQuestionRepository questions;
    private final TestAttemptRepository attempts;

    public TestController(UserRepository users, TestQuestionRepository questions, TestAttemptRepository attempts) {
        this.users = users;
        this.questions = questions;
        this.attempts = attempts;
    }

    // ---------- list ----------

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");

        List<TestAttempt> mine = attempts.findByUserIdOrderByIdDesc(u.getId());
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map.Entry<String, String> t : TITLES.entrySet()) {
            long available = questions.countByCategoryAndActiveTrue(t.getKey());
            int best = -1;
            int tries = 0;
            for (TestAttempt a : mine) {
                if (a.getCategory().equals(t.getKey()) && "SUBMITTED".equals(a.getStatus())) {
                    tries++;
                    best = Math.max(best, percent(a));
                }
            }
            out.add(map("category", t.getKey().toLowerCase(), "title", t.getValue(), "available", available,
                    "questions", (int) Math.min(PER_TEST, available), "minutes", MINUTES, "passPercent", PASS_PERCENT,
                    "bestPercent", best, "attempts", tries));
        }
        return ResponseEntity.ok(out);
    }

    // ---------- start ----------

    @PostMapping("/{category}/start")
    public ResponseEntity<?> start(@PathVariable String category, Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");

        String cat = category == null ? "" : category.trim().toUpperCase();
        if (!TITLES.containsKey(cat)) return msg(HttpStatus.NOT_FOUND, "Test not found.");

        // refresh must not give a new set of questions: continue the running test while time is left
        TestAttempt open = attempts.findFirstByUserIdAndCategoryAndStatusOrderByIdDesc(u.getId(), cat, "IN_PROGRESS").orElse(null);
        if (open != null) {
            if (remaining(open) > 0) return ResponseEntity.ok(startPayload(open));
            open.setStatus("EXPIRED");
            attempts.save(open);
        }

        List<TestQuestion> pool = new ArrayList<>(questions.findByCategoryAndActiveTrue(cat));
        if (pool.size() < 5) return msg(HttpStatus.BAD_REQUEST, "This test has no questions yet.");
        Collections.shuffle(pool);
        List<TestQuestion> picked = pool.subList(0, Math.min(PER_TEST, pool.size()));

        TestAttempt a = new TestAttempt();
        a.setUser(u);
        a.setCategory(cat);
        a.setQuestionIds(picked.stream().map(q -> String.valueOf(q.getId())).collect(Collectors.joining(",")));
        a.setTotal(picked.size());
        a.setTimeLimitSec(MINUTES * 60);
        a.setStartedAt(LocalDateTime.now());
        a.setStatus("IN_PROGRESS");
        a = attempts.save(a);
        return ResponseEntity.ok(startPayload(a));
    }

    // ---------- submit ----------

    @PostMapping("/attempts/{id}/submit")
    public ResponseEntity<?> submit(@PathVariable Long id, @RequestBody SubmitRequest body, Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");

        TestAttempt a = attempts.findByIdAndUserId(id, u.getId()).orElse(null);
        if (a == null) return msg(HttpStatus.NOT_FOUND, "Test not found.");
        if ("SUBMITTED".equals(a.getStatus())) return ResponseEntity.ok(result(a)); // double click / retry
        if (!"IN_PROGRESS".equals(a.getStatus())) return msg(HttpStatus.BAD_REQUEST, "This test has ended.");

        long elapsed = Duration.between(a.getStartedAt(), LocalDateTime.now()).getSeconds();
        if (elapsed > a.getTimeLimitSec() + GRACE_SEC) {
            a.setStatus("EXPIRED");
            attempts.save(a);
            return msg(HttpStatus.BAD_REQUEST, "Time is over. Please start the test again.");
        }

        Map<String, Integer> given = body == null || body.answers() == null ? Map.of() : body.answers();
        Map<Long, TestQuestion> byId = loadQuestions(a);
        int score = 0;
        List<String> saved = new ArrayList<>();
        for (Long qid : ids(a)) {
            TestQuestion q = byId.get(qid);
            Integer chosen = given.get(String.valueOf(qid));
            int pick = (chosen == null || chosen < 0 || chosen > 3) ? -1 : chosen;
            if (q != null && pick == q.getCorrectIndex()) score++;
            saved.add(qid + ":" + pick);
        }

        a.setScore(score);
        a.setAnswers(String.join(",", saved));
        a.setTimeTakenSec((int) Math.min(elapsed, a.getTimeLimitSec()));
        a.setStatus("SUBMITTED");
        a.setSubmittedAt(LocalDateTime.now());
        attempts.save(a);
        return ResponseEntity.ok(result(a));
    }

    // ---------- history and result ----------

    @GetMapping("/attempts")
    public ResponseEntity<?> history(Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");

        List<Map<String, Object>> out = new ArrayList<>();
        for (TestAttempt a : attempts.findByUserIdOrderByIdDesc(u.getId())) {
            if (!"SUBMITTED".equals(a.getStatus())) continue;
            out.add(map("id", a.getId(), "category", a.getCategory().toLowerCase(), "title", TITLES.get(a.getCategory()),
                    "score", a.getScore(), "total", a.getTotal(), "percent", percent(a),
                    "passed", percent(a) >= PASS_PERCENT, "timeTakenSec", a.getTimeTakenSec(), "submittedAt", a.getSubmittedAt()));
        }
        return ResponseEntity.ok(out);
    }

    @GetMapping("/attempts/{id}")
    public ResponseEntity<?> one(@PathVariable Long id, Authentication auth) {
        User u = me(auth).orElse(null);
        if (u == null) return msg(HttpStatus.UNAUTHORIZED, "Please login again.");
        TestAttempt a = attempts.findByIdAndUserId(id, u.getId()).orElse(null);
        if (a == null) return msg(HttpStatus.NOT_FOUND, "Result not found.");
        if (!"SUBMITTED".equals(a.getStatus())) return msg(HttpStatus.BAD_REQUEST, "This test is not finished.");
        return ResponseEntity.ok(result(a));
    }

    // ---------- helpers ----------

    private Map<String, Object> startPayload(TestAttempt a) {
        Map<Long, TestQuestion> byId = loadQuestions(a);
        List<Map<String, Object>> qs = new ArrayList<>();
        for (Long qid : ids(a)) {
            TestQuestion q = byId.get(qid);
            if (q == null) continue;
            // no correct answer and no explanation here
            qs.add(map("id", q.getId(), "text", q.getQuestionText(),
                    "options", List.of(q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD())));
        }
        return map("attemptId", a.getId(), "category", a.getCategory().toLowerCase(), "title", TITLES.get(a.getCategory()),
                "total", qs.size(), "timeLimitSec", a.getTimeLimitSec(), "remainingSec", remaining(a), "questions", qs);
    }

    private Map<String, Object> result(TestAttempt a) {
        Map<Long, TestQuestion> byId = loadQuestions(a);
        Map<Long, Integer> chosen = new LinkedHashMap<>();
        for (String pair : a.getAnswers().split(",")) {
            String[] p = pair.split(":");
            if (p.length == 2) {
                try {
                    chosen.put(Long.parseLong(p[0]), Integer.parseInt(p[1]));
                } catch (NumberFormatException ignored) {
                    // skip a damaged pair
                }
            }
        }

        List<Map<String, Object>> review = new ArrayList<>();
        int skipped = 0;
        for (Long qid : ids(a)) {
            TestQuestion q = byId.get(qid);
            if (q == null) continue;
            int pick = chosen.getOrDefault(qid, -1);
            if (pick < 0) skipped++;
            review.add(map("id", q.getId(), "text", q.getQuestionText(),
                    "options", List.of(q.getOptionA(), q.getOptionB(), q.getOptionC(), q.getOptionD()),
                    "selected", pick, "correct", q.getCorrectIndex(), "isCorrect", pick == q.getCorrectIndex(),
                    "explanation", q.getExplanation() == null ? "" : q.getExplanation()));
        }
        int pct = percent(a);
        return map("attemptId", a.getId(), "category", a.getCategory().toLowerCase(), "title", TITLES.get(a.getCategory()),
                "score", a.getScore(), "total", a.getTotal(), "percent", pct, "passed", pct >= PASS_PERCENT,
                "passPercent", PASS_PERCENT, "skipped", skipped, "wrong", a.getTotal() - a.getScore() - skipped,
                "timeTakenSec", a.getTimeTakenSec(), "submittedAt", a.getSubmittedAt(), "review", review);
    }

    private Map<Long, TestQuestion> loadQuestions(TestAttempt a) {
        Map<Long, TestQuestion> map = new LinkedHashMap<>();
        for (TestQuestion q : questions.findByIdIn(ids(a))) map.put(q.getId(), q);
        return map;
    }

    private static List<Long> ids(TestAttempt a) {
        List<Long> out = new ArrayList<>();
        for (String s : a.getQuestionIds().split(",")) {
            try {
                if (!s.isBlank()) out.add(Long.parseLong(s.trim()));
            } catch (NumberFormatException ignored) {
                // skip a damaged id
            }
        }
        return out;
    }

    private static long remaining(TestAttempt a) {
        long elapsed = Duration.between(a.getStartedAt(), LocalDateTime.now()).getSeconds();
        return Math.max(0, a.getTimeLimitSec() - elapsed);
    }

    private static int percent(TestAttempt a) {
        return a.getTotal() == 0 ? 0 : Math.round(a.getScore() * 100f / a.getTotal());
    }

    private static Map<String, Object> map(Object... kv) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i + 1 < kv.length; i += 2) m.put(String.valueOf(kv[i]), kv[i + 1]);
        return m;
    }

    private Optional<User> me(Authentication auth) {
        if (auth == null || auth.getName() == null) return Optional.empty();
        return users.findByGmailIgnoreCase(auth.getName());
    }

    private static ResponseEntity<?> msg(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }
}