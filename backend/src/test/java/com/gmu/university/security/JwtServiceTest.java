package com.gmu.university.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static final long EXPIRATION_MS = 3_600_000L;

    @Test
    void blankSecretIsRejected() {
        assertThatThrownBy(() -> new JwtService("   ", EXPIRATION_MS))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET")
                .hasMessageNotContaining("   ");
    }

    @Test
    void missingSecretIsRejected() {
        assertThatThrownBy(() -> new JwtService(null, EXPIRATION_MS))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }

    @Test
    void shortSecretIsRejectedWithoutLeakingTheValue() {
        String shortSecret = "short-secret-value-1234567890";

        assertThatThrownBy(() -> new JwtService(shortSecret, EXPIRATION_MS))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32")
                .hasMessageNotContaining(shortSecret);
    }

    @Test
    void nonPositiveExpirationIsRejected() {
        assertThatThrownBy(() -> new JwtService("0123456789abcdef0123456789abcdef", 0))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("expiration");
    }

    @Test
    void validSecretIssuesAndParsesToken() {
        JwtService jwtService = new JwtService("0123456789abcdef0123456789abcdef", EXPIRATION_MS);
        UserDetails user = User.withUsername("student@gmu.edu")
                .password("unused")
                .authorities("ROLE_STUDENT")
                .build();

        String token = jwtService.generateToken(user);

        assertThat(token).isNotBlank();
        assertThat(jwtService.extractUsername(token)).isEqualTo("student@gmu.edu");
        assertThat(jwtService.isTokenValid(token, user)).isTrue();
        assertThat(jwtService.getExpirationMs()).isEqualTo(EXPIRATION_MS);
    }
}
