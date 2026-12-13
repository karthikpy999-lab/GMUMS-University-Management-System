
package com.gmu.university.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    @Override
    public void run(String... args) {
        // Automatic demo-user creation disabled for public release.
        // Existing database users and records are preserved.
    }
}
