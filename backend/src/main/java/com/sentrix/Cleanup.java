package com.sentrix;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Apaga contas de visitante antigas para o banco não crescer sem limite. */
@Component
class Cleanup {
    private final JdbcTemplate jdbc;
    Cleanup(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    @Scheduled(initialDelay = 60_000, fixedDelay = 3_600_000)
    void visitantes() {
        jdbc.update("DELETE FROM users WHERE email LIKE 'visitante-%@sentrix.demo' AND created_at < now() - interval '24 hours'");
    }
}
