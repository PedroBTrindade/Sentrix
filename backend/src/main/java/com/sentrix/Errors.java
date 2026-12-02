package com.sentrix;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

class ApiException extends RuntimeException {
    final HttpStatus status;
    ApiException(HttpStatus status, String msg) { super(msg); this.status = status; }
}

@RestControllerAdvice
class Errors {
    private static ResponseEntity<Map<String, String>> err(HttpStatus s, String m) { return ResponseEntity.status(s).body(Map.of("erro", m)); }

    @ExceptionHandler(ApiException.class)
    ResponseEntity<Map<String, String>> api(ApiException e) { return err(e.status, e.getMessage()); }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Map<String, String>> invalid(MethodArgumentNotValidException e) {
        var f = e.getBindingResult().getFieldError();
        return err(HttpStatus.BAD_REQUEST, f != null ? f.getDefaultMessage() : "Dados inválidos.");
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String, String>> unreadable(HttpMessageNotReadableException e) { return err(HttpStatus.BAD_REQUEST, "Requisição inválida."); }

    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<Map<String, String>> db(DataAccessException e) { e.printStackTrace(); return err(HttpStatus.INTERNAL_SERVER_ERROR, "Erro no banco de dados."); }
}
