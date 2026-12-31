package com.acropolis.careerplatform.auth.config;

import com.acropolis.careerplatform.auth.service.*;
import com.github.benmanes.caffeine.cache.*;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {
    @Bean
    SecurityFilterChain security(HttpSecurity http, Tokens tokens, AuthService auth,
            @Value("${FRONTEND_ORIGIN:http://localhost:5173}") String origin) throws Exception {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);

        return http.cors(c -> c.configurationSource(source))
            // Only Authorization bearer headers are accepted. No session cookies.
            .csrf(c -> c.disable())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .addFilterBefore(new AuthLimit(), BearerTokenAuthenticationFilter.class)
            .authorizeHttpRequests(a -> a
                .requestMatchers("/api/v1/ai/**").denyAll()
                .requestMatchers(HttpMethod.GET, "/actuator/health","/swagger-ui.html","/swagger-ui/**","/v3/api-docs","/v3/api-docs/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/register", "/api/v1/auth/login",
                    "/api/v1/auth/refresh","/api/v1/auth/forgot-password","/api/v1/auth/reset-password").permitAll()
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .anyRequest().authenticated())
            .oauth2ResourceServer(o -> o.jwt(j -> j.decoder(raw -> {
                var jwt = tokens.verify(raw, "access");
                try {
                    var current = auth.sessionUser(Long.parseLong(jwt.getSubject()),jwt.getClaim("sv"));
                    if (!current.role().name().equals(jwt.getClaimAsString("role")))
                        throw new BadJwtException("Role changed");
                } catch (ResponseStatusException invalid) {
                    throw new BadJwtException("Inactive account");
                }
                return jwt;
            }).jwtAuthenticationConverter(jwt -> new JwtAuthenticationToken(jwt,
                List.of(new SimpleGrantedAuthority("ROLE_" + jwt.getClaimAsString("role")))))))
            .build();
    }

    private static class AuthLimit extends OncePerRequestFilter {
        private final Cache<String, AtomicInteger> attempts = Caffeine.newBuilder()
            .maximumSize(10000).expireAfterWrite(Duration.ofMinutes(1)).build();

        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                FilterChain chain) throws IOException, ServletException {
            if ("POST".equals(request.getMethod()) && request.getServletPath().startsWith("/api/v1/auth/")
                    && attempts.get(request.getRemoteAddr(), k -> new AtomicInteger()).incrementAndGet() > 60) {
                response.sendError(429);
                return;
            }
            chain.doFilter(request, response);
        }
    }
}





