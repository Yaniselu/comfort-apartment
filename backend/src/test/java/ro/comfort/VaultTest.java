package ro.comfort;

import java.nio.file.*;
import java.time.*;
import java.util.Base64;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class VaultTest {
    @TempDir Path temp;
    final String key = Base64.getEncoder().encodeToString(new byte[32]);
    final LocalDateTime start = LocalDateTime.of(2026,12,17,15,0);
    final LocalDateTime end = LocalDateTime.of(2026,12,19,11,0);
    final Vault.Guide guide = new Vault.Guide("sample street","9","000","keys","ssid","test-pass",
            "quiet","heat","parking","check out","contact","");

    Vault at(LocalDateTime time) throws Exception {
        return new Vault(key,temp.toString(),Clock.fixed(time.atZone(Apartment.ZONE).toInstant(),Apartment.ZONE));
    }

    @Test void accessWindowIsInclusiveThenExclusiveAcrossRestarts() throws Exception {
        var vault=at(start.minusHours(1));
        vault.configure(guide);
        var issued=vault.issue(start,end);
        assertTrue(vault.unlock(issued.code()).isEmpty());
        assertEquals(guide,at(start).unlock(issued.code().toLowerCase()).orElseThrow().guide());
        assertTrue(at(end.minusSeconds(1)).unlock(issued.code().replace("-","")).isPresent());
        assertTrue(at(end).unlock(issued.code()).isEmpty());
        assertTrue(at(end).dashboard().stays().isEmpty());
    }

    @Test void noPlaintextAndTamperingFailsClosed() throws Exception {
        var vault=at(start);
        vault.configure(guide);
        var issued=vault.issue(start,end);
        var path=temp.resolve("guide.enc");
        byte[] ciphertext=Files.readAllBytes(path);
        assertFalse(new String(ciphertext).contains(guide.wifi()));
        assertFalse(new String(ciphertext).contains(issued.code()));
        ciphertext[13]^=1;
        Files.write(path,ciphertext);
        assertThrows(javax.crypto.AEADBadTagException.class,()->at(start));
    }

    @Test void revokedAndUnknownCodesFail() throws Exception {
        var vault=at(start);
        vault.configure(guide);
        var issued=vault.issue(start,end);
        assertTrue(vault.unlock("not-a-code").isEmpty());
        vault.revoke(issued.stay().id());
        assertTrue(at(start).unlock(issued.code()).isEmpty());
    }

    @Test void rejectsMissingGuidePastEndAndDaylightSavingTransitions() throws Exception {
        var vault=at(start);
        assertThrows(ResponseStatusException.class,()->vault.issue(start,end));
        vault.configure(guide);
        assertThrows(ResponseStatusException.class,()->vault.issue(start,start));
        assertThrows(ResponseStatusException.class,()->vault.issue(start.minusDays(2),start.minusDays(1)));
        for(var time:new LocalDateTime[]{LocalDateTime.of(2027,3,28,3,30),LocalDateTime.of(2027,10,31,3,30)})
            assertThrows(ResponseStatusException.class,()->vault.issue(time,time.plusHours(2)));
    }
}
