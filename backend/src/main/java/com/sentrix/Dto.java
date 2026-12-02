package com.sentrix;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

public class Dto {
    public record CadastroReq(
        @NotBlank(message = "Preencha o nome.") @Size(max = 80, message = "Nome muito longo.") String name,
        @NotBlank(message = "Preencha o e-mail.") @Email(message = "E-mail inválido.") @Size(max = 120, message = "E-mail muito longo.") String email,
        @NotBlank(message = "Preencha a senha.") @Size(min = 6, max = 72, message = "A senha precisa ter entre 6 e 72 caracteres.") String pass) {}
    public record LoginReq(
        @NotBlank(message = "Preencha o e-mail.") String email,
        @NotBlank(message = "Preencha a senha.") String pass) {}
    public record CodeReq(@NotBlank(message = "Informe o código da tranca.") String code) {}
    public record LockReq(boolean locked) {}
    public record PowerReq(
        @Min(value = 0, message = "Bateria entre 0 e 100.") @Max(value = 100, message = "Bateria entre 0 e 100.") Integer bat,
        Boolean emerg) {}

    public record UserView(String name, String email) {}
    public record AuthRes(String token, UserView user) {}
    public record DoorView(long id, String code, String name, String place, boolean open, boolean locked,
                           int bat, boolean emerg, Long until, boolean noPower) {}
    public record EventView(long id, Long doorId, String who, String type, String text, boolean alert, Instant createdAt, String door) {}
    public record Estado(long now, List<DoorView> doors, List<EventView> events, List<EventView> alerts) {}
}
