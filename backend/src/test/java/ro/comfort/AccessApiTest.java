package ro.comfort;

import java.nio.file.Path;
import java.time.Clock;
import java.util.Base64;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AccessApiTest {
    @TempDir Path temp;
    MockMvc mvc;
    Security security;
    static final String FAKE="unit-test-credential-never-used";
    @BeforeEach void setup() throws Exception {
        var clock=Clock.systemUTC();
        var vault=new Vault(Base64.getEncoder().encodeToString(new byte[32]),temp.toString(),clock);
        security=new Security(FAKE,clock);
        mvc=MockMvcBuilders.standaloneSetup(new AccessApi(vault,security),new PublicApi(""))
            .setControllerAdvice(new RequestErrors()).addFilters(security).build();
    }
    @Test void noStoreRejectsCrossSiteAndMissingHeader() throws Exception {
        mvc.perform(post("/api/unlock").content("{}")).andExpect(status().isForbidden());
        mvc.perform(post("/api/unlock").header("Sec-Fetch-Site","cross-site").header("X-Comfort","1").content("{}"))
              .andExpect(status().isForbidden()).andExpect(header().string("Cache-Control","no-store, private"));
        mvc.perform(post("/api/unlock").header("X-Comfort","1").content("x".repeat(33000)))
              .andExpect(status().is(413));
        var result=mvc.perform(get("/api/public")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertFalse(result.contains("guide"));
        assertFalse(result.contains("code"));
    }
    @Test void onlyCurrentAdminTokenWorks() throws Exception {
        var token=security.login("admin",FAKE);
        checkDashboard("forged",401);
        checkDashboard(token,200);
        security.logout();
        checkDashboard(token,401);
    }

    void checkDashboard(String token, int statusCode) throws Exception {
        mvc.perform(post("/api/admin/dashboard").contentType(MediaType.APPLICATION_JSON)
                .header("X-Comfort","1").header("Authorization","Bearer "+token).content("{}"))
           .andExpect(status().is(statusCode));
    }

    @Test void noDetailsOrRejectedValuesInErrors() throws Exception {
        mvc.perform(post("/api/admin/dashboard").header("X-Comfort","1").contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isUnauthorized()).andExpect(content().string(""));
        mvc.perform(post("/api/unlock").header("X-Comfort","1").contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"PRIVATE_VALUE_NEVER_ECHO_IN_RESPONSE\"}"))
           .andExpect(status().isBadRequest()).andExpect(content().string(""));
    }

    @Test void throttleFailedLogins() throws Exception {
        for(int i=1;i<=6;i++){
            mvc.perform(post("/api/login").contentType(MediaType.APPLICATION_JSON).header("X-Comfort","1")
                   .content("{\"username\":\"admin\",\"password\":\"wrong\"}"))
               .andExpect(status().is(i==6?429:401));
        }
    }
}
