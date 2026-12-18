package ro.comfort;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.security.*;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;
import static java.nio.charset.StandardCharsets.UTF_8;
import static org.springframework.http.HttpStatus.*;

@Component
final class Security extends OncePerRequestFilter {
    private final Map<String, Bucket> attempts = new HashMap<>();
    private final byte[] passwordHash;
    private final SecureRandom rng = new SecureRandom();
    private final Clock clock;
    private byte[] session;
    private Instant expires = Instant.MIN;

    Security(@Value("${ADMIN_PASSWORD}") String password, Clock clock) {
        if (password.length()<24 || password.length()>128) throw new IllegalStateException("Set a random ADMIN_PASSWORD (24-128 chars)");
        passwordHash = Vault.digest(password).getBytes(UTF_8);
        this.clock = clock;
    }

    private record Bucket(long minute, int count) {}

    @Scheduled(fixedDelay = 60000)
    synchronized void cleanup() {
        long minute = clock.instant().getEpochSecond()/60;
        attempts.values().removeIf(b -> b.minute() != minute);
        if (!clock.instant().isBefore(expires)) session = null;
    }

    synchronized void limit(String scope, String ip, int max) {
        long minute = clock.instant().getEpochSecond()/60;
        cleanup();
        for (String key : List.of(scope, scope + "/" + ip)) {
            int n = attempts.getOrDefault(key, new Bucket(minute, 0)).count();
            if (n >= (key.equals(scope) ? max * 20 : max)) throw new ResponseStatusException(TOO_MANY_REQUESTS);
            attempts.put(key, new Bucket(minute, n+1));
        }
    }

    synchronized String login(String username, String password) {
        if (!MessageDigest.isEqual(passwordHash, Vault.digest(password).getBytes(UTF_8)) || !"admin".equals(username))
            throw new ResponseStatusException(UNAUTHORIZED);
        byte[] bytes = new byte[32];
        rng.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        session = Vault.digest("Bearer " + token).getBytes(UTF_8);
        expires = clock.instant().plusSeconds(900);
        return token;
    }

    synchronized void requireAdmin(String bearer) {
        if (session==null || bearer==null || !clock.instant().isBefore(expires) ||
                !MessageDigest.isEqual(session, Vault.digest(bearer).getBytes(UTF_8)))
            throw new ResponseStatusException(UNAUTHORIZED);
    }

    synchronized void logout() { session = null; }

    @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        res.setHeader("Content-Security-Policy", "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; " +
                "object-src 'none'; style-src 'self' 'unsafe-inline'; form-action 'self'; img-src 'self' data:; " +
                "connect-src 'self'; script-src 'self'; media-src 'self'");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Referrer-Policy","no-referrer");
        res.setHeader("X-Frame-Options","DENY");
        res.setHeader("Strict-Transport-Security","max-age=31536000");
        res.setHeader("Permissions-Policy","geolocation=(), microphone=(), camera=(), payment=()");
        res.setHeader("Cross-Origin-Resource-Policy","same-origin");
        res.setHeader("Cache-Control","no-store, private");
        if ("POST".equals(req.getMethod())) {
            String site = req.getHeader("Sec-Fetch-Site");
            if ((site!=null && !site.equals("same-origin")) || !"1".equals(req.getHeader("X-Comfort"))) {
                res.setStatus(403); return;
            }
            if (req.getContentLengthLong()<0 || req.getContentLengthLong()>32768) {
                res.setStatus(413); return;
            }
        } else if (!Set.of("GET","HEAD").contains(req.getMethod())) {
            res.setStatus(405); return;
        }
        chain.doFilter(req, res);
    }
}
