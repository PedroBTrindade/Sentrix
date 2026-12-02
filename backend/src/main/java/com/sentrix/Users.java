package com.sentrix;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

@Service
class Users {
    final JdbcTemplate jdbc;
    final BCryptPasswordEncoder enc = new BCryptPasswordEncoder();
    Users(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** Cria o usuário e já cadastra Porta Principal e Garagem. */
    long create(String name, String email, String pass) {
        Long id = jdbc.queryForObject("INSERT INTO users(name,email,pass_hash) VALUES(?,?,?) RETURNING id", Long.class, name, email, enc.encode(pass));
        jdbc.update("INSERT INTO doors(user_id,code,name,place) SELECT ?,code,name,place FROM locks WHERE code IN('PRI-1001','GAR-2305')", id);
        return id;
    }
}
