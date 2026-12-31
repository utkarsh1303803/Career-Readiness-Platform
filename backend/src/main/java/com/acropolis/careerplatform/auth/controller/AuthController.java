package com.acropolis.careerplatform.auth.controller;

import com.acropolis.careerplatform.auth.dto.AuthDtos.*;
import com.acropolis.careerplatform.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;

@RestController
@RequestMapping("/api/v1")
public class AuthController {
    private final AuthService service;

    public AuthController(AuthService service) { this.service = service; }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("permitAll()")
    public UserResponse register(@Valid @RequestBody RegisterRequest request) {
        return service.register(request);
    }

    @PostMapping("/auth/login")
    @PreAuthorize("permitAll()")
    public TokenResponse login(@Valid @RequestBody LoginRequest request) {
        return service.login(request);
    }

    @PostMapping("/auth/refresh")
    @PreAuthorize("permitAll()")
    public TokenResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return service.refresh(request);
    }

    @GetMapping("/auth/me")
    @PreAuthorize("isAuthenticated()")
    public UserResponse me(Principal principal) {
        return service.me(Long.parseLong(principal.getName()));
    }

    @GetMapping("/admin/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse user(@PathVariable long id) {
        return service.me(id);
    }
}
