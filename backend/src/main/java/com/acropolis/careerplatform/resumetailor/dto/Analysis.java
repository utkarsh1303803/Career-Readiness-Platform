package com.acropolis.careerplatform.resumetailor.dto;

import java.util.List;
import java.util.Set;
import java.util.UUID;

public record Analysis(Long baseResumeId, UUID revision, String jdHash, List<Span> spans,
                       List<Keyword> keywords, Double coverageBefore) {
    public enum Section { CAREER_OBJECTIVE, TECHNICAL_SKILLS, PROJECT_TECHNOLOGY, PROJECT_DESCRIPTION }
    public enum Group { PRESENT, SUPPORTED, UNSUPPORTED }
    // Offsets in the original paragraph. Labels, project names and delimiters stay outside.
    public record Span(int paragraphId, int start, int end, Section section, String project, String text) {}
    public record Keyword(String term, Long skillId, Group group, Set<String> evidence, Set<String> projects) {}
}
