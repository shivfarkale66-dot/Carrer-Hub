package com.example.demo.security;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.web.filter.OncePerRequestFilter;

// Live site must use HTTPS only. Behind Render/any proxy, X-Forwarded-Proto tells us the real scheme
// (server.forward-headers-strategy=framework makes request.isSecure() honour it).
// - GET/HEAD over http  -> permanent redirect to the https URL
// - anything else over http -> refused (a password or token must never travel over plain http)
public class HttpsOnlyFilter extends OncePerRequestFilter {

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        // platform health checks run inside the private network over http
        return "/api/health".equals(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {

        if (request.isSecure()) {
            chain.doFilter(request, response);
            return;
        }

        String method = request.getMethod();
        if ("GET".equals(method) || "HEAD".equals(method)) {
            String query = request.getQueryString();
            String target = "https://" + request.getServerName()
                    + request.getRequestURI() + (query == null ? "" : "?" + query);
            response.setStatus(308);
            response.setHeader("Location", target);
            return;
        }

        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType("application/json");
        response.getWriter().write("{\"message\":\"HTTPS is required. Please use the https:// address.\"}");
    }
}