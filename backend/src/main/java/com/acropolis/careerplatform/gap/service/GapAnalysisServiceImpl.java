package com.acropolis.careerplatform.gap.service;

import com.acropolis.careerplatform.gap.dto.GapReportResponse;
import com.acropolis.careerplatform.gap.dto.GapReportResponse.Item;
import com.acropolis.careerplatform.profile.service.ProfileService;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.StudentSkillResponse;
import com.acropolis.careerplatform.skill.service.TargetService;
import java.util.Comparator;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly=true)
public class GapAnalysisServiceImpl implements GapAnalysisService {
    private final TargetService targets;
    private final ProfileService profiles;
    private final com.acropolis.careerplatform.internship.service.HiringService hiring;
    private final int required;
    private final int preferred;

    public GapAnalysisServiceImpl(TargetService targets, ProfileService profiles,
            com.acropolis.careerplatform.internship.service.HiringService hiring,
            @Value("${matching.weight.required}") int required, @Value("${matching.weight.preferred}") int preferred) {
        this.targets = targets;
        this.hiring = hiring;
        this.profiles = profiles;
        this.required = required;
        this.preferred = preferred;
    }

    public GapReportResponse report(long owner,long roleId) {
        return calculate(owner,roleId,targets.requirements(roleId));
    }

    public GapReportResponse internship(long owner,long internshipId) {
        var requirements=hiring.match(owner,internshipId).internship().requirements().stream()
            .map(r -> new com.acropolis.careerplatform.skill.dto.TargetDtos.RequirementResponse(
                r.skillId(),r.skill(),r.minLevel(),r.requirementType().name())).toList();
        return calculate(owner,null,requirements);
    }

    private GapReportResponse calculate(long owner,Long roleId,
            java.util.List<com.acropolis.careerplatform.skill.dto.TargetDtos.RequirementResponse> requirements) {
        var evidence = profiles.skills(owner).stream()
            .collect(Collectors.toMap(StudentSkillResponse::skillId, s -> s));
        var items = requirements.stream().map(r -> {
            var skill = evidence.get(r.skillId());
            String type = skill == null ? "MISSING" : skill.evidenceType();
            int weight = r.requirementType().equals("REQUIRED") ? required : preferred;
            if (!type.equals("ASSESSED"))
                return new Item(r.skillId(),r.skill(),r.requirementType(),weight,r.requiredLevel(),
                    type,null,null,null,"NO_EVIDENCE");
            int gap = Math.max(0,r.requiredLevel()-skill.level());
            return new Item(r.skillId(),r.skill(),r.requirementType(),weight,r.requiredLevel(),
                type,skill.level(),gap,weight*gap,gap == 0 ? "MET" : "PARTIAL");
        }).sorted(Comparator.comparing(Item::priority,Comparator.nullsLast(Comparator.reverseOrder()))
            .thenComparing(Item::skillId)).toList();
        return new GapReportResponse(roleId,items);
    }
}

