package com.acropolis.careerplatform.skill.dto;

public class TargetDtos {
    public record RoleResponse(Long id,String name) {}
    public record RequirementResponse(Long skillId,String skill,int requiredLevel,String requirementType) {}
}
