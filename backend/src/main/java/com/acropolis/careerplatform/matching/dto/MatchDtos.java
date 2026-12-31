package com.acropolis.careerplatform.matching.dto;

import java.util.List;

public class MatchDtos {
    public enum Kind { REQUIRED, PREFERRED }
    public record Requirement(Long skillId,String skill,Kind requirementType,int minLevel) {}
    public record Item(Long skillId,String skill,Kind requirementType,int requiredLevel,Integer studentLevel,
        String evidenceType,String status,String reason,int weight,double factor,double coverage) {}
    public record MatchResponse(double score,String band,List<Item> items) {}
}
