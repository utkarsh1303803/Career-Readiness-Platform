package com.acropolis.careerplatform.assessment.dto;

import java.util.List;
import java.time.Instant;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

public class QuizDtos {
    public record Question(@NotBlank @Size(max=1000) String text,
        @NotNull @Size(min=2,max=8) List<@NotBlank @Size(max=500) String> options,
        @NotNull @Min(0) Integer correctIndex, @NotNull @Min(1) @Max(5) Integer level,
        @NotNull @Min(1) @Max(100) Integer marks) {}
    public record QuizRequest(@NotNull @Positive Long skillId, @NotBlank @Size(max=120) String title,
        @NotNull @Min(1) @Max(180) Integer durationMinutes,
        @NotNull @Size(min=1,max=100) List<@Valid @NotNull Question> questions) {}
    public record AdminResponse(Long id, QuizRequest quiz) {}
    public record QuizResponse(Long id, Long skillId, String title, int durationMinutes, int count) {}
    public record Prompt(String text, List<String> options, int level, int marks) {}
    public record AnswerRequest(@NotNull @Min(0) Integer question, @NotNull @Min(0) Integer choice) {}
    public record AttemptResponse(Long id, Long assessmentId, Long skillId, String title,
        Instant startedAt, Instant deadline, Instant submittedAt, Double score, Integer levelAwarded) {}
    public record PlayerResponse(AttemptResponse attempt, List<Prompt> questions, List<Integer> answers, Instant serverTime) {}
}
