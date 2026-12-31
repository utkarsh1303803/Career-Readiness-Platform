package com.acropolis.careerplatform.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public class UserAdminDtos {
    public record UserRequest(@NotBlank @Size(max=100) String name,@Email @NotBlank @Size(max=254) String email,
        @NotNull com.acropolis.careerplatform.auth.entity.Role role,@NotNull Boolean active,@Size(max=72) String password) {}
    public record UserResponse(Long id,String name,String email,com.acropolis.careerplatform.auth.entity.Role role,boolean active) {}
}
