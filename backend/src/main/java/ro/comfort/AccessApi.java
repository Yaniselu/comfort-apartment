package ro.comfort;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping(path="/api", consumes="application/json")
final class AccessApi {
    private final Vault vault;
    private final Security security;
    AccessApi(Vault vault, Security security) { this.vault = vault; this.security = security; }

    record Login(@NotBlank @Size(max=50) String username, @NotBlank @Size(max=128) String password) {}
    record Code(@NotBlank @Size(max=32) String code) {}
    record Range(@NotNull LocalDateTime start, @NotNull LocalDateTime end) {}
    record Revoke(@NotNull UUID id) {}

    @PostMapping("/login")
    Map<String,String> login(@Valid @RequestBody Login body, HttpServletRequest req) {
        security.limit("login",req.getRemoteAddr(),5);
        return Map.of("token",security.login(body.username(),body.password()));
    }

    @PostMapping("/unlock")
    Vault.Guest unlock(@Valid @RequestBody Code body, HttpServletRequest req) {
        security.limit("unlock",req.getRemoteAddr(),20);
        return vault.unlock(body.code()).orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED));
    }

    @PostMapping("/admin/guide")
    Vault.Dashboard configure(@RequestHeader("Authorization") String auth, @Valid @RequestBody Vault.Guide guide) {
        security.requireAdmin(auth);
        vault.configure(guide);
        return vault.dashboard();
    }

    @PostMapping("/admin/dashboard")
    Vault.Dashboard dashboard(@RequestHeader("Authorization") String auth) {
        security.requireAdmin(auth);
        return vault.dashboard();
    }

    @PostMapping("/admin/issue")
    Vault.Issued issue(@RequestHeader("Authorization") String auth, @Valid @RequestBody Range range) {
        security.requireAdmin(auth);
        return vault.issue(range.start(),range.end());
    }

    @PostMapping("/admin/revoke")
    Vault.Dashboard revoke(@RequestHeader("Authorization") String auth, @Valid @RequestBody Revoke request) {
        security.requireAdmin(auth);
        vault.revoke(request.id());
        return vault.dashboard();
    }

    @PostMapping("/admin/logout")
    void logout(@RequestHeader("Authorization") String auth) {
        security.requireAdmin(auth);
        security.logout();
    }
}
