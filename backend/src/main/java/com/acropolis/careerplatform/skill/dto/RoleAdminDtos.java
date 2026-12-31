package com.acropolis.careerplatform.skill.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public class RoleAdminDtos {
    public record Need(@NotNull Long skillId,@Min(1) @Max(5) int minLevel,
        @NotNull @Pattern(regexp="PREFERRED|REQUIRED") String requirementType) {}
    public record RoleRequest(@NotBlank @Size(max=100) String name,@NotEmpty @Size(max=60) List<@Valid @NotNull Need> requirements) {}
    public record RoleResponse(Long id,String name,List<Need> requirements) {}
}
