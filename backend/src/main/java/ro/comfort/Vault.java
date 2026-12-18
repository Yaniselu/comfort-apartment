package ro.comfort;

import jakarta.validation.constraints.*;
import java.nio.ByteBuffer;
import java.nio.file.*;
import java.security.*;
import java.time.*;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import static java.nio.charset.StandardCharsets.UTF_8;
import static org.springframework.http.HttpStatus.*;

@Service
final class Vault {
    record Guide(@NotBlank @Size(max=200) String address, @NotBlank @Size(max=200) String apartment,
                 @NotBlank @Size(max=100) String door, @NotBlank @Size(max=1500) String entry,
                 @NotBlank @Size(max=150) String ssid, @NotBlank @Size(max=150) String wifi,
                 @NotBlank @Size(max=200) String quiet, @NotBlank @Size(max=1500) String heat,
                 @NotBlank @Size(max=1000) String parking, @NotBlank @Size(max=1000) String checkout,
                 @NotBlank @Size(max=200) String contact, @NotNull @Size(max=1500) String notes) {}
    record Stay(UUID id, Instant start, Instant end) {}
    record Issued(Stay stay, String code) {}
    record Guest(Guide guide, Instant expires, long remainingSeconds) {}
    record Dashboard(Guide guide, List<Stay> stays) {}
    private record State(Guide guide, Map<String, Stay> grants) {}
    private final Path file;
    private final Clock clock;
    private final SecretKeySpec key;
    private final SecureRandom rng = new SecureRandom();
    private final JsonMapper json = JsonMapper.builder().build();
    private State state;

    Vault(@Value("${APP_KEY}") String encoded, @Value("${DATA_DIR:data}") String directory, Clock clock)
            throws Exception {
        this.clock = clock;
        byte[] raw = Base64.getDecoder().decode(encoded);
        if (raw.length != 32) throw new IllegalStateException("APP_KEY must contain 32 random bytes");
        key = new SecretKeySpec(raw, "AES");
        file = Files.createDirectories(Path.of(directory)).resolve("guide.enc");
        if (Files.exists(file)) {
            var bytes = Files.readAllBytes(file);
            var iv = Arrays.copyOf(bytes, 12);
            state = json.readValue(cipher(Cipher.DECRYPT_MODE, iv).doFinal(bytes, 12, bytes.length-12), State.class);
        } else {
            state = new State(null, Map.of());
        }
    }

    private Cipher cipher(int mode, byte[] iv) throws GeneralSecurityException {
        var c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(mode, key, new GCMParameterSpec(128, iv));
        return c;
    }

    // Only publish the new state after the authenticated snapshot replaces the previous one.
    private void save(State next) {
        try {
            byte[] iv = new byte[12];
            rng.nextBytes(iv);
            byte[] body = cipher(Cipher.ENCRYPT_MODE, iv).doFinal(json.writeValueAsBytes(next));
            var temp = Files.createTempFile(file.getParent(), "snapshot", ".tmp");
            try {
                Files.write(temp, ByteBuffer.allocate(12+body.length).put(iv).put(body).array());
                Files.move(temp, file, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
                state = next;
            } finally { Files.deleteIfExists(temp); }
        } catch (Exception e) {
            throw new ResponseStatusException(SERVICE_UNAVAILABLE);
        }
    }

    static String digest(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(UTF_8)));
        } catch (GeneralSecurityException e) { throw new IllegalStateException(e); }
    }

    synchronized Dashboard dashboard() {
        purge();
        return new Dashboard(state.guide(), state.grants().values().stream()
                .sorted(Comparator.comparing(Stay::start)).toList());
    }

    synchronized void configure(Guide guide) { save(new State(guide, state.grants())); }

    synchronized Issued issue(LocalDateTime start, LocalDateTime end) {
        if (state.guide() == null) throw new ResponseStatusException(CONFLICT);
        var zone = Apartment.ZONE;
        if (zone.getRules().getValidOffsets(start).size()!=1 || zone.getRules().getValidOffsets(end).size()!=1)
            throw new ResponseStatusException(BAD_REQUEST);
        var from = start.atZone(zone).toInstant();
        var to = end.atZone(zone).toInstant();
        if (!to.isAfter(from) || !to.isAfter(clock.instant()) || to.isAfter(clock.instant().plus(Duration.ofDays(1095))))
            throw new ResponseStatusException(BAD_REQUEST);
        purge();
        if (state.grants().size() >= 500) throw new ResponseStatusException(CONFLICT);
        var stay = new Stay(UUID.randomUUID(), from, to);
        // 12 random base32 characters, independent of dates and internal identifiers.
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        StringBuilder code = new StringBuilder();
        for (int i=0;i<12;i++) code.append(alphabet.charAt(rng.nextInt(alphabet.length())));
        var grants = new HashMap<>(state.grants());
        grants.put(digest(code.toString()), stay);
        save(new State(state.guide(), grants));
        return new Issued(stay, code.insert(8,'-').insert(4,'-').toString());
    }

    synchronized Optional<Guest> unlock(String input) {
        var hash = digest(input.toUpperCase(Locale.ROOT).replace("-","").replace(" ",""));
        var grant = state.grants().get(hash);
        var now = clock.instant();
        if (grant == null || now.isBefore(grant.start()) || !now.isBefore(grant.end())) return Optional.empty();
        return Optional.of(new Guest(state.guide(), grant.end(), Duration.between(now,grant.end()).toSeconds()));
    }

    synchronized void revoke(UUID id) {
        var grants = new HashMap<>(state.grants());
        if (grants.values().removeIf(stay -> stay.id().equals(id))) save(new State(state.guide(), grants));
    }

    @Scheduled(fixedDelay = 3600000)
    synchronized void purge() {
        var grants = new HashMap<>(state.grants());
        if (grants.values().removeIf(s -> !s.end().isAfter(clock.instant()))) save(new State(state.guide(), grants));
    }
}
