package com.acropolis.careerplatform.matching.service;

import com.acropolis.careerplatform.matching.dto.MatchDtos.*;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.StudentSkillResponse;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

@Service
@org.springframework.boot.context.properties.EnableConfigurationProperties(MatchingProperties.class)
public class MatchingEngineImpl implements MatchingEngine {
    private final MatchingProperties config;

    public MatchingEngineImpl(MatchingProperties config) { this.config = config; }

    public MatchResponse score(List<Requirement> requirements,List<StudentSkillResponse> skills) {
        var byId = skills.stream().collect(Collectors.toMap(StudentSkillResponse::skillId,s -> s));
        var items = new ArrayList<Item>();
        double sum = 0;
        int total = 0;
        var factors = config.evidence();
        for (var r : requirements) {
            int weight = r.requirementType()==Kind.REQUIRED ? config.weight().required() : config.weight().preferred();
            var skill = byId.get(r.skillId());
            String type = skill==null ? "MISSING" : skill.evidenceType();
            double factor = switch (type) {
                case "ASSESSED" -> factors.assessed();
                case "DEMONSTRATED" -> factors.demonstrated();
                case "SELF_DECLARED" -> factors.selfDeclared();
                default -> 0;
            };
            double coverage = skill==null ? 0 : factor * Math.min(1.0,skill.level()/(double)r.minLevel());
            String status = skill==null ? "MISSING" : type.equals("SELF_DECLARED") ? "UNVERIFIED"
                : coverage>=1 ? "MET" : "PARTIAL";
            String reason = switch (status) {
                case "MISSING" -> "No skill recorded. Add or assess this skill.";
                case "UNVERIFIED" -> "Self-declared level. Take an assessment for full evidence credit.";
                case "MET" -> "Assessed level meets or exceeds the target.";
                default -> skill.level()<r.minLevel() ? "Recorded level is below the target."
                    : "Demonstrated work receives partial credit until assessed.";
            };
            items.add(new Item(r.skillId(),r.skill(),r.requirementType(),r.minLevel(),
                skill==null ? null : skill.level(),type,status,reason,weight,factor,coverage));
            sum += weight * coverage;
            total += weight;
        }
        double score = total==0 ? 0 : Math.round(1000*sum/total)/10.0;
        var bands = config.bands();
        return new MatchResponse(score,score>=bands.strong() ? "STRONG" :
            score>=bands.moderate() ? "MODERATE" : "DEVELOPING",items);
    }
}
