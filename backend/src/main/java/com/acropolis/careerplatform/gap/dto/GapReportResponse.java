package com.acropolis.careerplatform.gap.dto;

import java.util.List;

public record GapReportResponse(Long roleId,List<Item> items) {
    public record Item(Long skillId,String skill,String requirementType,int weight,int requiredLevel,
        String evidenceType,Integer assessedLevel,Integer gap,Integer priority,String status) {}
}

