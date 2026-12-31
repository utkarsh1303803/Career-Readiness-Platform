package com.acropolis.careerplatform.internship.dto;

import com.acropolis.careerplatform.matching.dto.MatchDtos.*;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.ProjectResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.List;
import java.math.BigDecimal;

public class HiringDtos {
    public enum Mode { REMOTE, HYBRID, ONSITE }
    public enum Posting { DRAFT, OPEN, CLOSED }
    public enum Stage { APPLIED, SHORTLISTED, REJECTED, WITHDRAWN }

    public record CompanyRequest(@NotBlank @Size(max=120) String name,@NotBlank @Size(max=100) String domain,
        @Size(max=500) @Pattern(regexp="(https?://[^\\s/]+(/\\S*)?)?") String website,
        @NotBlank @Size(max=3000) String description,
        @Size(max=120) String headquarters,
        @Pattern(regexp="(1-10|11-50|51-200|201-500|501-1000|1001-5000|5001[+])?") String companySize,
        @Size(max=500) @Pattern(regexp="(https?://[^\\s/]+(/\\S*)?)?") String careersUrl,
        @Email @Size(max=254) String hiringEmail) {}
    public record CompanyResponse(Long id,String name,String domain,String website,String description,
        String headquarters,String companySize,String careersUrl,String hiringEmail) {}
    public record RequirementRequest(@NotNull @Positive Long skillId,@NotNull Kind requirementType,
        @NotNull @Min(1) @Max(5) Integer minLevel) {}
    public record Terms(
        @Min(0) @Max(10000000) Integer monthlyStipend,
        @Min(1) @Max(60) Integer durationMonths,
        @Min(1) @Max(100000) Integer vacancies,
        @Min(0) @Max(10) @Digits(integer=2,fraction=2) BigDecimal minCgpa,
        @Min(0) @Max(100) @Digits(integer=3,fraction=2) BigDecimal minTenth,
        @Min(0) @Max(100) @Digits(integer=3,fraction=2) BigDecimal minTwelfth,
        @Min(0) @Max(100) Integer maxBacklogs,
        @Min(1950) @Max(2150) Integer graduationYear,
        @Size(max=500) String branches) {}
    public record JobRequest(@NotBlank @Size(max=150) String title,@NotBlank @Size(max=6000) String description,
        @NotBlank @Size(max=120) String location,@NotNull Mode mode,@NotNull LocalDate deadline,
        @NotNull @Size(min=1,max=50) List<@Valid @NotNull RequirementRequest> requirements,@Valid Terms terms) {}
    public record JobResponse(Long id,CompanyResponse company,String title,String description,String location,
        Mode mode,LocalDate deadline,Posting status,List<Requirement> requirements,Terms terms) {}
    public record PostingRequest(@NotNull Posting status) {}
    public record ShortlistRequest(@NotNull @Size(min=1,max=50) List<@NotNull @Positive Long> applicationIds,
        @Size(max=1000) String note) {}
    public record DecisionRequest(@NotNull Stage status,@Size(max=1000) String note) {}
    public record ListingResponse(JobResponse internship,MatchResponse match,List<String> eligibilityIssues) {}
    public record Factor(String name,int max,double points,List<String> matches) {}
    public record Evidence(double total,List<Factor> factors,String resumeState,int keywordCount,boolean legacy) {}
    public record ProjectFinding(String title,List<String> signals,List<String> skills,String repository,
        List<String> repositorySignals,String excerpt,String focus) {}
    public record Evaluation(Instant at,double total,List<Factor> factors,List<ProjectFinding> projects,
        List<String> missing,boolean ai) {}
    public record ApplicationResponse(Long id,JobResponse internship,String studentName,MatchResponse match,
        Stage status,String recruiterNote,Instant appliedOn,Instant changedOn,List<ProjectResponse> projects,
        boolean resumeAttached,String uploadedResumeName,com.acropolis.careerplatform.profile.dto.ProfileDtos.ResumeResponse resume,Evidence evidence,Evaluation evaluation) {}
}





