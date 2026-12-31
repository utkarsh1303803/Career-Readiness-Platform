package com.acropolis.careerplatform.recommendation.dto;

import jakarta.validation.constraints.*;

public class PlanDtos {
    public enum Status { TODO, IN_PROGRESS, DONE }
    public record ProgressRequest(@NotNull @Positive Long roleId,@NotNull Status status) {}
    public record TaskResponse(Long id,Long skillId,String skill,int level,int priority,String title,
        String instructions,int durationMinutes,Status status) {}
}
