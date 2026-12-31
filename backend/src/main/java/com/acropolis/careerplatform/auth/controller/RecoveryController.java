package com.acropolis.careerplatform.auth.controller;

import com.acropolis.careerplatform.auth.service.PasswordRecovery;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/v1/auth")
public class RecoveryController {
    public record Forgot(@NotBlank @Email @Size(max=254) String email) {}
    public record Reset(@NotNull @Pattern(regexp="[A-Za-z0-9_-]{43}") String token,
                        @NotBlank @Size(min=8,max=72) String password) {}
    private final PasswordRecovery recovery;
    public RecoveryController(PasswordRecovery recovery){this.recovery=recovery;}

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void forgot(@Valid @RequestBody Forgot input){ recovery.request(input.email()); }

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@Valid @RequestBody Reset input){ recovery.reset(input.token(),input.password()); }
}
