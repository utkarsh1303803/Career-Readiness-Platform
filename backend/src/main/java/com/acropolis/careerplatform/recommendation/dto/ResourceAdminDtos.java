package com.acropolis.careerplatform.recommendation.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;

public class ResourceAdminDtos {
    public record ResourceRequest(@NotNull Long skillId,@Min(2) @Max(5) int level,@NotBlank @Size(max=140) String title,@NotBlank @Size(max=4000) String instructions,@Min(1) @Max(1440) int durationMinutes) {}
    public record ResourceResponse(Long id,Long skillId,int level,String title,String instructions,int durationMinutes) {}
}
