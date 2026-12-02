package com.sentrix;

import com.sentrix.Dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api")
class AuthController {
    private final JdbcTemplate jdbc; private final Users users; private final Jwt jwt;
    AuthController(JdbcTemplate jdbc, Users users, Jwt jwt) { this.jdbc = jdbc; this.users = users; this.jwt = jwt; }

    @PostMapping("/cadastro")
    AuthRes cadastro(@Valid @RequestBody CadastroReq r) {
        String email = r.email().trim().toLowerCase(), name = r.name().trim();
        Integer n = jdbc.queryForObject("SELECT count(*) FROM users WHERE email=?", Integer.class, email);
        if (n != null && n > 0) throw new ApiException(HttpStatus.CONFLICT, "Este e-mail já está cadastrado.");
        return new AuthRes(jwt.make(users.create(name, email, r.pass()), name), new UserView(name, email));
    }

    @PostMapping("/login")
    AuthRes login(@Valid @RequestBody LoginReq r) {
        var rows = jdbc.queryForList("SELECT id,name,email,pass_hash FROM users WHERE email=?", r.email().trim().toLowerCase());
        if (rows.isEmpty() || !users.enc.matches(r.pass(), (String) rows.get(0).get("pass_hash")))
            throw new ApiException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos.");
        var u = rows.get(0);
        return new AuthRes(jwt.make(((Number) u.get("id")).longValue(), (String) u.get("name")), new UserView((String) u.get("name"), (String) u.get("email")));
    }

    @PostMapping("/visitante")
    AuthRes visitante() {
        String email = "visitante-" + UUID.randomUUID().toString().substring(0, 6) + "@sentrix.demo";
        return new AuthRes(jwt.make(users.create("Visitante Demo", email, UUID.randomUUID().toString()), "Visitante Demo"), new UserView("Visitante Demo", email));
    }

    @GetMapping("/health")
    java.util.Map<String, Object> health() { return java.util.Map.of("ok", true); }

    @GetMapping("/me")
    UserView me(@RequestAttribute("uid") long uid) {
        var rows = jdbc.query("SELECT name,email FROM users WHERE id=?", (rs, i) -> new UserView(rs.getString(1), rs.getString(2)), uid);
        if (rows.isEmpty()) throw new ApiException(HttpStatus.UNAUTHORIZED, "Sessão inválida.");
        return rows.get(0);
    }
}
