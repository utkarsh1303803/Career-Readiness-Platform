package com.acropolis.careerplatform.recommendation.service;

import com.acropolis.careerplatform.recommendation.dto.PlanDtos.*;
import com.acropolis.careerplatform.recommendation.entity.Recommendation;
import com.acropolis.careerplatform.recommendation.repository.*;
import com.acropolis.careerplatform.gap.service.GapAnalysisService;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Service
public class RecommendationServiceImpl implements RecommendationService {
    private final GapAnalysisService gaps;
    private final LearningResourceRepository resources;
    private final RecommendationRepository progress;

    public RecommendationServiceImpl(GapAnalysisService gaps, LearningResourceRepository resources,
            RecommendationRepository progress) {
        this.gaps = gaps;
        this.resources = resources;
        this.progress = progress;
    }

    @Transactional(readOnly=true)
    public List<TaskResponse> plan(long owner,long roleId) {
        var ranked = gaps.report(owner,roleId).items().stream()
            .filter(i -> i.gap()!=null && i.gap()>0).toList();
        if (ranked.isEmpty()) return List.of();
        var options = resources.findBySkillIdInOrderByLevel(ranked.stream().map(i -> i.skillId()).toList());
        var stored = progress.findByUserIdAndRoleId(owner,roleId).stream()
            .collect(Collectors.toMap(p -> p.resourceId,p -> p.status));
        var result = new ArrayList<TaskResponse>();
        for (var gap : ranked) {
            for (var resource : options) {
                if (!resource.skillId.equals(gap.skillId()) || resource.level <= gap.assessedLevel()
                        || resource.level > gap.requiredLevel()) continue;
                result.add(new TaskResponse(resource.getId(),resource.skillId,gap.skill(),resource.level,
                    gap.priority(),resource.title,resource.instructions,resource.durationMinutes,
                    stored.getOrDefault(resource.getId(),Status.TODO)));
            }
        }
        return result;
    }

    @Transactional
    public void update(long owner,long resourceId,ProgressRequest input) {
        if (plan(owner,input.roleId()).stream().noneMatch(task -> task.id()==resourceId))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        var row = progress.findByUserIdAndRoleIdAndResourceId(owner,input.roleId(),resourceId)
            .orElseGet(Recommendation::new);
        row.userId = owner;
        row.roleId = input.roleId();
        row.resourceId = resourceId;
        row.status = input.status();
        progress.save(row);
    }
}
