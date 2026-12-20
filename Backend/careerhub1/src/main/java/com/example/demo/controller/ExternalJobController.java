package com.example.demo.controller;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

// Live jobs from the official Adzuna API (India). We only SHOW the data; the Apply button of the
// website opens "redirectUrl", the original job page, where the real apply process happens.
//
//   GET /api/external-jobs?what=java&where=bhopal&page=1
//
// Needs two free keys from developer.adzuna.com:  ADZUNA_APP_ID  and  ADZUNA_APP_KEY
@RestController
@RequestMapping("/api/external-jobs")
public class ExternalJobController {

    private static final int PER_PAGE = 15;
    private static final long CACHE_MS = 5 * 60 * 1000L; // same search is answered from memory for 5 minutes

    private record Cached(long at, Map<String, Object> body) {}

    private final Map<String, Cached> cache = new ConcurrentHashMap<>();
    private final RestClient http = RestClient.create();

    @Value("${app.adzuna.app-id:}")
    private String appId;

    @Value("${app.adzuna.app-key:}")
    private String appKey;

    @Value("${app.adzuna.country:in}")
    private String country;

    @GetMapping
    public ResponseEntity<?> search(
            @RequestParam(defaultValue = "") String what,
            @RequestParam(defaultValue = "") String where,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "90") int days) {

        if (appId.isBlank() || appKey.isBlank()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("configured", false, "message", "Live jobs are not set up yet."));
        }

        what = clean(what);
        where = clean(where);
        page = Math.max(1, Math.min(page, 20));
        days = Math.max(0, Math.min(days, 365)); // 0 = any date; old posts are often already closed

        String key = (what + "|" + where + "|" + page + "|" + days).toLowerCase();
        Cached hit = cache.get(key);
        if (hit != null && System.currentTimeMillis() - hit.at() < CACHE_MS) {
            return ResponseEntity.ok(hit.body());
        }

        try {
            UriComponentsBuilder builder = UriComponentsBuilder
                    .fromUriString("https://api.adzuna.com/v1/api/jobs/" + country.toLowerCase() + "/search/" + page)
                    .queryParam("app_id", appId)
                    .queryParam("app_key", appKey)
                    .queryParam("results_per_page", PER_PAGE)
                    .queryParam("sort_by", "date")
                    .queryParam("content-type", "application/json");
            if (days > 0) builder.queryParam("max_days_old", days);
            if (!what.isEmpty()) builder.queryParam("what", what);
            if (!where.isEmpty()) builder.queryParam("where", where);
            URI uri = builder.build().encode().toUri();

            @SuppressWarnings("unchecked")
            Map<String, Object> raw = http.get().uri(uri).accept(MediaType.APPLICATION_JSON).retrieve().body(Map.class);
            if (raw == null) throw new IllegalStateException("empty response");

            long total = asLong(raw.get("count"));
            List<Map<String, Object>> jobs = new ArrayList<>();
            Object results = raw.get("results");
            if (results instanceof List<?> list) {
                for (Object o : list) {
                    if (o instanceof Map<?, ?> m) {
                        Map<String, Object> job = toJob(m);
                        String title = str(job.get("title")).trim();
                        // skip empty titles and dummy "test" postings
                        if (!title.isEmpty() && !title.equalsIgnoreCase("test")) jobs.add(job);
                    }
                }
            }

            Map<String, Object> body = Map.of(
                    "configured", true,
                    "source", "Adzuna",
                    "attributionUrl", "https://www.adzuna.in",
                    "total", total,
                    "page", page,
                    "pages", Math.min(20L, Math.max(1L, (total + PER_PAGE - 1) / PER_PAGE)),
                    "jobs", jobs);

            if (cache.size() > 500) cache.clear(); // keeps memory small
            cache.put(key, new Cached(System.currentTimeMillis(), body));
            return ResponseEntity.ok(body);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of("configured", true, "message", "Live jobs are not available right now. Please try again in a minute."));
        }
    }

    // ---------- helpers ----------

    private static Map<String, Object> toJob(Map<?, ?> m) {
        Map<String, Object> j = new java.util.LinkedHashMap<>();
        j.put("id", str(m.get("id")));
        j.put("title", stripTags(str(m.get("title"))));
        j.put("company", stripTags(nested(m, "company", "display_name")));
        j.put("location", stripTags(nested(m, "location", "display_name")));
        j.put("category", nested(m, "category", "label"));
        j.put("type", contractLabel(str(m.get("contract_time")), str(m.get("contract_type"))));
        j.put("salary", salary(m.get("salary_min"), m.get("salary_max")));
        j.put("description", shorten(stripTags(str(m.get("description"))), 230));
        j.put("created", str(m.get("created")));
        j.put("redirectUrl", safeUrl(str(m.get("redirect_url"))));
        return j;
    }

    private static String clean(String s) {
        String t = s == null ? "" : s.trim().replaceAll("[\\r\\n\\t]", " ");
        return t.length() > 60 ? t.substring(0, 60) : t;
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    private static String nested(Map<?, ?> m, String a, String b) {
        Object x = m.get(a);
        if (x instanceof Map<?, ?> inner) return str(inner.get(b));
        return "";
    }

    private static long asLong(Object o) {
        if (o instanceof Number n) return n.longValue();
        try {
            return Long.parseLong(str(o));
        } catch (NumberFormatException e) {
            return 0L;
        }
    }

    private static String stripTags(String s) {
        return s.replaceAll("<[^>]*>", "").replace("&amp;", "&").replace("&nbsp;", " ").replaceAll("\\s{2,}", " ").trim();
    }

    private static String shorten(String s, int max) {
        if (s.length() <= max) return s;
        int cut = s.lastIndexOf(' ', max);
        return s.substring(0, cut > 100 ? cut : max) + "...";
    }

    // only real web links are passed to the browser
    private static String safeUrl(String u) {
        return (u.startsWith("https://") || u.startsWith("http://")) ? u : "";
    }

    private static String contractLabel(String time, String contract) {
        String t = time.replace('_', ' ').trim();
        String c = contract.replace('_', ' ').trim();
        String out = !t.isEmpty() ? t : c;
        return out.isEmpty() ? "" : Character.toUpperCase(out.charAt(0)) + out.substring(1);
    }

    private static String salary(Object min, Object max) {
        if (!(min instanceof Number lo) || lo.doubleValue() <= 0) return "";
        String a = lakh(lo.doubleValue());
        if (max instanceof Number hi && hi.doubleValue() > lo.doubleValue() + 1) {
            return a + " - " + lakh(hi.doubleValue()) + " a year";
        }
        return a + " a year";
    }

    private static String lakh(double inr) {
        if (inr >= 100000) {
            double l = inr / 100000.0;
            return "\u20B9" + (l == Math.rint(l) ? String.valueOf((long) l) : String.format("%.1f", l)) + "L";
        }
        return "\u20B9" + (long) inr;
    }
}