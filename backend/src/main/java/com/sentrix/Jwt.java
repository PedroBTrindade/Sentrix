package com.sentrix;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Date;

@Component
class Jwt implements HandlerInterceptor {
    private final SecretKey key;

    Jwt(@Value("${JWT_SECRET:}") String secret) throws Exception {
        // Sem JWT_SECRET, gera uma chave aleatória (as sessões caem a cada reinício). Defina JWT_SECRET em produção.
        if (secret.isBlank()) { byte[] r = new byte[32]; new SecureRandom().nextBytes(r); secret = new String(r, StandardCharsets.ISO_8859_1); }
        key = Keys.hmacShaKeyFor(MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8)));
    }

    String make(long id, String name) {
        return Jwts.builder().subject(String.valueOf(id)).claim("name", name)
            .expiration(new Date(System.currentTimeMillis() + 7L * 24 * 3600 * 1000)).signWith(key).compact();
    }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
        if ("OPTIONS".equals(req.getMethod())) return true;
        try {
            String h = req.getHeader("Authorization");
            if (h == null || !h.startsWith("Bearer ")) throw new IllegalArgumentException();
            Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(h.substring(7)).getPayload();
            req.setAttribute("uid", Long.parseLong(c.getSubject()));
            req.setAttribute("name", c.get("name", String.class));
            return true;
        } catch (Exception e) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Sessão expirada. Entre novamente.");
        }
    }
}

@Configuration
class WebConfig implements WebMvcConfigurer {
    private final Jwt jwt;
    private final String[] origins;

    WebConfig(Jwt jwt, @Value("${CORS_ORIGINS:}") String origins) {
        this.jwt = jwt;
        this.origins = origins.isBlank() ? new String[0] : origins.split("\\s*,\\s*");
    }

    @Override
    public void addInterceptors(InterceptorRegistry r) {
        r.addInterceptor(jwt).addPathPatterns("/api/**")
            .excludePathPatterns("/api/login", "/api/cadastro", "/api/visitante", "/api/health");
    }

    /** Só necessário se o front for hospedado em outro domínio (CORS_ORIGINS=https://meu-front.onrender.com). */
    @Override
    public void addCorsMappings(CorsRegistry r) {
        if (origins.length > 0)
            r.addMapping("/api/**").allowedOrigins(origins).allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS").allowedHeaders("*");
    }

    /** Serve o build do React e devolve index.html para rotas do React Router (/login, /portas/3...). */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry r) {
        r.addResourceHandler("/**").addResourceLocations("classpath:/static/").resourceChain(true)
            .addResolver(new PathResourceResolver() {
                @Override
                protected Resource getResource(String path, Resource location) throws IOException {
                    Resource res = location.createRelative(path);
                    if (res.exists() && res.isReadable()) return res;
                    if (path.startsWith("api/") || path.contains(".")) return null;
                    Resource index = new ClassPathResource("/static/index.html");
                    return index.exists() ? index : null;
                }
            });
    }
}
