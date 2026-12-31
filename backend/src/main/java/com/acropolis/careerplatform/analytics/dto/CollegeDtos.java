package com.acropolis.careerplatform.analytics.dto;

import jakarta.validation.constraints.*;
import java.util.List;
import java.time.LocalDate;

public class CollegeDtos {
    public record DepartmentRequest(@NotNull Long collegeId,@NotBlank @Size(max=100) String name,
        @NotBlank @Size(max=100) String programme) {}
    public record DepartmentResponse(Long id,Long collegeId,String name,String programme) {}
    public record MemberRequest(@NotNull Long departmentId,@NotNull Long studentId) {}
    public record MemberResponse(Long id,Long departmentId,Long studentId) {}
    public record StudentResponse(Long departmentId,Long studentId,String student) {}
    public record TrainingRequest(@NotNull Long departmentId,@NotNull Long skillId,
        @NotBlank @Size(max=150) String title,@NotNull LocalDate starts,@NotNull LocalDate ends) {}
    public record EnrollmentRequest(@NotNull Long studentId,@NotNull @Pattern(regexp="ENROLLED|COMPLETED|DROPPED") String status) {}
    public record ProgramResponse(Long id,Long departmentId,Long skillId,String title,LocalDate starts,
        LocalDate ends,List<EnrollmentRequest> enrollments) {}
    public record GapResponse(Long departmentId,String skill,long students,long assessed,long belowTarget,long met) {}
    public record OutcomeResponse(Long departmentId,String status,long applications) {}
    public record ReadinessResponse(Long departmentId,long students,long targets,long assessed,long met) {}
}
