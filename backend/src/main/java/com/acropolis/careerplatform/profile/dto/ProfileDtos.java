package com.acropolis.careerplatform.profile.dto;

import java.time.LocalDate;
import java.math.BigDecimal;
import jakarta.validation.constraints.*;

public class ProfileDtos {
    private static final String URL = "(?:https?://[^\\s/]+(?:/\\S*)?)?";
    public record ProfileRequest(@Size(max=100) String department, @Size(max=50) String rollNo,
        @Min(1) @Max(8) Integer year, @Size(max=150) String headline,
        @Size(max=300) String careerGoal, @Size(max=2000) String bio,
        @Size(max=150) String institution,@Size(max=100) String degree,
        @Min(1950) @Max(2150) Integer graduationYear,@Positive Long targetRoleId,
        @Pattern(regexp="REMOTE|HYBRID|ONSITE") String workMode,
        @Min(0) @Max(10) @Digits(integer=2,fraction=2) BigDecimal cgpa,
        @Min(0) @Max(100) @Digits(integer=3,fraction=2) BigDecimal tenthPercent,
        @Min(0) @Max(100) @Digits(integer=3,fraction=2) BigDecimal twelfthPercent,
        @Min(0) @Max(100) Integer backlogs) {}
    public record ProfileResponse(String department, String rollNo, Integer year, String headline, String careerGoal, String bio,
        String institution,String degree,Integer graduationYear,Long targetRoleId,String workMode,
        BigDecimal cgpa,BigDecimal tenthPercent,BigDecimal twelfthPercent,Integer backlogs) {}
    public record TargetRequest(@NotNull @Positive Long targetRoleId) {}
    public record ResumeSkill(String name,Integer level,String evidenceType,Integer declaredLevel) {}
    // Explicit allowlist. Student numbers and account identifiers are private.
    public record ResumeResponse(String name,String email,String headline,String bio,String institution,
        String degree,String department,Integer year,Integer graduationYear,String careerGoal,String workMode,
        java.util.List<ResumeSkill> skills,java.util.List<ProjectResponse> projects,
        java.util.List<CertificationResponse> certifications) {}
    public record StudentSkillRequest(@NotNull @Positive Long skillId, @NotNull @Min(1) @Max(5) Integer level) {}
    public record StudentSkillResponse(Long id, Long skillId, Integer level, String evidenceType, LocalDate assessedOn, Integer declaredLevel) {}
    public record ProjectRequest(@NotBlank @Size(max=150) String title, @Size(max=2000) String description, @Size(max=500) @Pattern(regexp=URL) String link) {}
    public record ProjectResponse(Long id, String title, String description, String link) {}
    public record CertificationRequest(@NotBlank @Size(max=150) String title, @NotBlank @Size(max=150) String issuer, @NotNull @PastOrPresent LocalDate issuedOn, @Size(max=500) @Pattern(regexp=URL) String link) {}
    public record CertificationResponse(Long id, String title, String issuer, LocalDate issuedOn, String link) {}
}



