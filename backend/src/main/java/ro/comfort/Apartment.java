package ro.comfort;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class Apartment {
    static final ZoneId ZONE = ZoneId.of("Europe/Bucharest");

    public static void main(String[] args) {
        SpringApplication.run(Apartment.class, args);
    }

    @Bean Clock clock() { return Clock.system(ZONE); }
}
