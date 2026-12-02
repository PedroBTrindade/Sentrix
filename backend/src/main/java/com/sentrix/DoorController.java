package com.sentrix;

import com.sentrix.Dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.web.bind.annotation.*;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Map;

@RestController
@RequestMapping("/api")
class DoorController {
    static class Door {
        long id; String code, name, place; boolean locked, open, emerg, lowSent, deadSent; int bat; Instant until, batAt;
    }
    private static final RowMapper<Door> MAP = (rs, i) -> {
        Door d = new Door();
        d.id = rs.getLong("id"); d.code = rs.getString("code"); d.name = rs.getString("name"); d.place = rs.getString("place");
        d.locked = rs.getBoolean("locked"); d.open = rs.getBoolean("open"); d.emerg = rs.getBoolean("emerg"); d.lowSent = rs.getBoolean("low_sent"); d.deadSent = rs.getBoolean("dead_sent");
        d.bat = rs.getInt("bat"); d.batAt = rs.getTimestamp("bat_at").toInstant();
        Timestamp t = rs.getTimestamp("unlock_until"); d.until = t == null ? null : t.toInstant();
        return d;
    };
    private final JdbcTemplate jdbc;
    DoorController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** Estado calculado na leitura (bateria e auto-trava): o servidor não precisa de timers. */
    private Door norm(Door d) {
        long now = System.currentTimeMillis(), st = (now - d.batAt.toEpochMilli()) / 1500;
        d.bat = (int) Math.max(0, Math.min(100, d.bat + (d.emerg ? -st : st)));
        if (st > 0) d.batAt = Instant.ofEpochMilli(d.batAt.toEpochMilli() + st * 1500);
        if (d.until != null && d.until.toEpochMilli() <= now) { d.locked = true; d.until = null; }
        return d;
    }
    private void save(Door d) {
        jdbc.update("UPDATE doors SET locked=?,open=?,unlock_until=?,bat=?,emerg=?,bat_at=?,low_sent=? WHERE id=?",
            d.locked, d.open, d.until == null ? null : Timestamp.from(d.until), d.bat, d.emerg, Timestamp.from(d.batAt), d.lowSent, d.id);
    }
    /** Só os avisos já enviados: não sobrescreve aberta/trancada de uma ação concorrente. */
    private void saveFlags(Door d) {
        jdbc.update("UPDATE doors SET low_sent=?,dead_sent=? WHERE id=?", d.lowSent, d.deadSent, d.id);
    }
    private static final RowMapper<EventView> EV = (rs, i) -> {
        // door_id é INT e pode ser NULL: o driver do Postgres não converte int4 -> Long em getObject(..., Long.class).
        long did = rs.getLong("door_id");
        Long doorId = rs.wasNull() ? null : did;
        return new EventView(rs.getLong("id"), doorId, rs.getString("who"), rs.getString("type"), rs.getString("text"),
            rs.getBoolean("alert"), rs.getTimestamp("created_at").toInstant(), rs.getString("door"));
    };
    private java.util.List<EventView> events(long uid, boolean onlyAlerts) {
        return jdbc.query("SELECT e.id,e.door_id,e.who,e.type,e.text,e.alert,e.created_at,d.name AS door FROM events e "
            + "LEFT JOIN doors d ON d.id=e.door_id WHERE e.user_id=? " + (onlyAlerts ? "AND e.alert " : "") + "ORDER BY e.id DESC LIMIT 40", EV, uid);
    }
    private void ev(long uid, Long doorId, String who, String type, String text, boolean alert) {
        jdbc.update("INSERT INTO events(user_id,door_id,who,type,text,alert) VALUES(?,?,?,?,?,?)", uid, doorId, who, type, text, alert);
    }
    private Door own(long id, long uid) {
        var l = jdbc.query("SELECT * FROM doors WHERE id=? AND user_id=?", MAP, id, uid);
        if (l.isEmpty()) throw new ApiException(HttpStatus.NOT_FOUND, "Porta não encontrada.");
        return norm(l.get(0));
    }
    private static boolean noPower(Door d) { return d.emerg && d.bat == 0; }
    private static final String NO_POWER = "Sem energia: a fechadura não responde. Use a abertura manual.";

    @GetMapping("/estado")
    Estado estado(@RequestAttribute("uid") long uid, @RequestAttribute("name") String name) {
        var doors = new ArrayList<DoorView>();
        for (Door d : jdbc.query("SELECT * FROM doors WHERE user_id=? ORDER BY id", MAP, uid)) {
            norm(d);
            // Avisos de energia: cada um dispara uma vez ao cruzar o limite e rearma quando a situação normaliza.
            boolean low = d.bat <= 20, dead = noPower(d);
            boolean lowEv = low && !d.lowSent, deadEv = dead && !d.deadSent;
            if (low != d.lowSent || dead != d.deadSent) { d.lowSent = low; d.deadSent = dead; saveFlags(d); }
            if (lowEv) ev(uid, d.id, name, "warn", "Bateria baixa em " + d.name + ": " + d.bat + "%. Restaure a energia da rede.", true);
            if (deadEv) ev(uid, d.id, name, "danger", "Sem energia em " + d.name + ": a bateria acabou. Use a abertura manual.", true);
            doors.add(new DoorView(d.id, d.code, d.name, d.place, d.open, d.locked, d.bat, d.emerg,
                d.until == null ? null : d.until.toEpochMilli(), dead));
        }
        // "alerts" separado: alertas antigos não somem da lista quando chegam muitos eventos comuns.
        return new Estado(System.currentTimeMillis(), doors, events(uid, false), events(uid, true));
    }

    @PostMapping("/portas")
    Map<String, Object> cadastrar(@RequestAttribute("uid") long uid, @RequestAttribute("name") String name, @Valid @RequestBody CodeReq r) {
        String code = r.code().trim().toUpperCase();
        var lock = jdbc.queryForList("SELECT name FROM locks WHERE code=?", code);
        if (lock.isEmpty()) throw new ApiException(HttpStatus.BAD_REQUEST, "Código inválido. Confira o código impresso na tranca.");
        Integer n = jdbc.queryForObject("SELECT count(*) FROM doors WHERE user_id=? AND code=?", Integer.class, uid, code);
        if (n != null && n > 0) throw new ApiException(HttpStatus.CONFLICT, "Esta tranca já está cadastrada na sua conta.");
        jdbc.update("INSERT INTO doors(user_id,code,name,place) SELECT ?,code,name,place FROM locks WHERE code=?", uid, code);
        String dn = (String) lock.get(0).get("name");
        ev(uid, null, name, "ok", dn + " cadastrada.", false);
        return Map.of("ok", true, "name", dn);
    }

    @PostMapping("/portas/{id}/abrir")
    Map<String, Object> abrir(@PathVariable long id, @RequestAttribute("uid") long uid, @RequestAttribute("name") String name) {
        Door d = own(id, uid);
        if (noPower(d)) {
            ev(uid, d.id, name, "danger", "Abertura negada em " + d.name + ": sem energia.", true);
            throw new ApiException(HttpStatus.CONFLICT, NO_POWER);
        }
        d.locked = false; d.until = Instant.now().plusSeconds(5); save(d);
        ev(uid, d.id, name, "ok", name + " destravou " + d.name + " por 5 s.", false);
        return Map.of("ok", true);
    }

    @PostMapping("/portas/{id}/trancar")
    Map<String, Object> trancar(@PathVariable long id, @RequestAttribute("uid") long uid, @RequestAttribute("name") String name, @RequestBody LockReq r) {
        Door d = own(id, uid);
        if (noPower(d)) throw new ApiException(HttpStatus.CONFLICT, NO_POWER);
        if (r.locked() && d.open) throw new ApiException(HttpStatus.CONFLICT, "Feche a porta antes de trancar.");
        d.locked = r.locked(); d.until = null; save(d);
        ev(uid, d.id, name, "info", name + (r.locked() ? " trancou " : " destrancou ") + d.name + ".", false);
        return Map.of("ok", true);
    }

    /** Clique na porta: abre/fecha, ou registra tentativa se estiver trancada. */
    @PostMapping("/portas/{id}/porta")
    Map<String, Object> porta(@PathVariable long id, @RequestAttribute("uid") long uid, @RequestAttribute("name") String name) {
        Door d = own(id, uid);
        if (d.locked && !d.open) {
            ev(uid, d.id, name, "tentativa", "Tentativa de abrir " + d.name + " trancada.", false);
            Integer n = jdbc.queryForObject("SELECT count(*) FROM events WHERE door_id=? AND type='tentativa' AND created_at>now()-interval '6 seconds'", Integer.class, d.id);
            Integer recent = jdbc.queryForObject("SELECT count(*) FROM events WHERE door_id=? AND type='suspeita' AND created_at>now()-interval '30 seconds'", Integer.class, d.id);
            // 3+ tentativas em 6 s = atividade suspeita (no máximo um alerta a cada 30 s por porta)
            if (n != null && n >= 3 && recent != null && recent == 0)
                ev(uid, d.id, name, "suspeita", "Atividade suspeita: " + n + " tentativas de abrir " + d.name + " trancada em poucos segundos.", true);
            return Map.of("negado", true);
        }
        d.open = !d.open; save(d);
        ev(uid, d.id, name, "info", d.name + (d.open ? " aberta." : " fechada."), false);
        return Map.of("ok", true);
    }

    @PostMapping("/portas/{id}/energia")
    Map<String, Object> energia(@PathVariable long id, @RequestAttribute("uid") long uid, @RequestAttribute("name") String name, @Valid @RequestBody PowerReq r) {
        Door d = own(id, uid);
        if (r.bat() != null) d.bat = r.bat();
        if (r.emerg() != null && r.emerg() != d.emerg) {
            d.emerg = r.emerg();
            ev(uid, d.id, name, d.emerg ? "danger" : "ok", d.emerg ? "Queda de energia: usando bateria de emergência." : "Energia da rede restabelecida.", true);
        }
        d.batAt = Instant.now(); save(d);
        return Map.of("ok", true);
    }

    @DeleteMapping("/portas/{id}")
    Map<String, Object> remover(@PathVariable long id, @RequestAttribute("uid") long uid, @RequestAttribute("name") String name) {
        Door d = own(id, uid);
        jdbc.update("DELETE FROM doors WHERE id=? AND user_id=?", id, uid);
        jdbc.update("DELETE FROM events WHERE door_id=? AND user_id=?", id, uid);
        ev(uid, null, name, "info", d.name + " removida da conta.", false);
        return Map.of("ok", true);
    }

    @DeleteMapping("/alertas")
    Map<String, Object> limpar(@RequestAttribute("uid") long uid) {
        jdbc.update("DELETE FROM events WHERE user_id=? AND alert", uid);
        return Map.of("ok", true);
    }
}
