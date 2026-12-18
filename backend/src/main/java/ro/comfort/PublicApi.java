package ro.comfort;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
final class PublicApi {
    record PublicSettings(String operator, boolean tour) {}
    private final PublicSettings settings;

    PublicApi(@Value("${PUBLIC_OPERATOR:}") String operator) {
        this.settings = new PublicSettings(operator, new ClassPathResource("static/tour.mp4").exists());
    }

    @GetMapping("/api/public")
    PublicSettings publicSettings() { return settings; }
}
