package com.sentrix;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;

import javax.sql.DataSource;
import java.net.URI;

@SpringBootApplication
@EnableScheduling
public class SentrixApplication {
    public static void main(String[] args) { SpringApplication.run(SentrixApplication.class, args); }

    /** Converte a DATABASE_URL do Render (postgresql://user:pass@host:5432/db) em JDBC. */
    @Bean
    DataSource dataSource(@Value("${DATABASE_URL}") String url) {
        HikariDataSource ds = new HikariDataSource();
        if (url.startsWith("jdbc:")) { ds.setJdbcUrl(url); }
        else {
            URI u = URI.create(url);
            String[] cred = u.getUserInfo().split(":", 2);
            int port = u.getPort() == -1 ? 5432 : u.getPort();
            // host interno do Render não tem ponto e não usa SSL; o externo usa
            String ssl = u.getHost().contains(".") ? "?sslmode=require" : "";
            ds.setJdbcUrl("jdbc:postgresql://" + u.getHost() + ":" + port + u.getPath() + ssl);
            ds.setUsername(cred[0]);
            ds.setPassword(cred[1]);
        }
        ds.setMaximumPoolSize(5);
        return ds;
    }

    @Bean
    CommandLineRunner seed(Users users, JdbcTemplate jdbc) {
        return a -> {
            // Migração idempotente: garante a coluna nova mesmo que o schema.sql não tenha sido reaplicado.
            jdbc.execute("ALTER TABLE doors ADD COLUMN IF NOT EXISTS dead_sent BOOLEAN DEFAULT false");
            Integer n = jdbc.queryForObject("SELECT count(*) FROM users WHERE email='demo@sentrix.com'", Integer.class);
            if (n != null && n == 0) users.create("Usuário Demo", "demo@sentrix.com", "123456");
        };
    }

}
