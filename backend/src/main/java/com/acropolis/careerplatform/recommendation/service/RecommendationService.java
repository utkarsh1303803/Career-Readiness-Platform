package com.acropolis.careerplatform.recommendation.service;

import java.util.List;
import com.acropolis.careerplatform.recommendation.dto.PlanDtos.*;

public interface RecommendationService {
    List<TaskResponse> plan(long owner,long roleId);
    void update(long owner,long resourceId,ProgressRequest input);
}
