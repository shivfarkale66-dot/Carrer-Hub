package com.example.demo.security;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Set;
import java.util.UUID;

import javax.crypto.SecretKey;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final String ISSUER = "careerhub";
    private static final long MIN_EXPIRY_MS = 5 * 60 * 1000L;          // 5 minutes
    private static final long MAX_EXPIRY_MS = 24 * 60 * 60 * 1000L;    // 24 hours

    // Secrets that were published in the project / examples. Never accept them.
    private static final Set<String> KNOWN_WEAK = Set.of(
            "change-this-to-a-long-random-secret-key-123456",
            "12345678901234567890123456789012",
            "secret", "jwtsecret", "mysecretkey");

    private final SecretKey key;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms:7200000}") long expirationMs) {

        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32
                || KNOWN_WEAK.contains(secret.trim().toLowerCase())
                || secret.chars().distinct().count() < 10) {
            throw new IllegalStateException(
                    "JWT_SECRET is missing or too weak. Use at least 32 random characters (64 is better). "
                            + "Generate one with:  openssl rand -base64 64");
        }
        if (expirationMs < MIN_EXPIRY_MS || expirationMs > MAX_EXPIRY_MS) {
            throw new IllegalStateException(
                    "JWT_EXPIRATION_MS must be between 5 minutes and 24 hours (300000 - 86400000).");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(String gmail, String role) {
        Date now = new Date();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .issuer(ISSUER)
                .subject(gmail)
                .claim("role", role)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    public String extractGmail(String token) {
        return parse(token).getSubject();
    }

    public String extractRole(String token) {
        String role = parse(token).get("role", String.class);
        return (role == null || role.isBlank()) ? "USER" : role;
    }

    public boolean isValid(String token) {
        try {
            parse(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    private Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .requireIssuer(ISSUER)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}