package com.acropolis.careerplatform.auth.dto;

import jakarta.validation.constraints.*;
import com.acropolis.careerplatform.auth.entity.Role;

public class AuthDtos {
    public record RegisterRequest(@NotBlank @Size(max=100) String name,
        @NotBlank @Email @Size(max=254) String email,
        @NotBlank @Size(min=8,max=72) String password) {}
    public record LoginRequest(@NotBlank @Email @Size(max=254) String email,
        @NotBlank @Size(max=72) String password) {}
    public record RefreshRequest(@NotBlank @Size(max=2048) String refreshToken) {}
    public record UserResponse(Long id, String name, String email, Role role) {}
    public record TokenResponse(String accessToken, String refreshToken, long expiresIn) {}
}
