package com.acropolis.careerplatform.skill.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public class SkillAdminDtos {
    public record SkillRequest(@NotBlank @Size(max=100) String name,@NotBlank @Size(max=100) String category,@Size(max=100) String taxonomyCode) {}
    public record SkillResponse(Long id,String name,String category,String taxonomyCode) {}
}
