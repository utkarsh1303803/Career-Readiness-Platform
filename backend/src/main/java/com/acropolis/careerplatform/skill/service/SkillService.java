package com.acropolis.careerplatform.skill.service;

import com.acropolis.careerplatform.common.dto.PageResponse;
import com.acropolis.careerplatform.skill.dto.SkillResponse;

public interface SkillService {
    java.util.Map<Long,String> names(java.util.List<Long> ids);
    boolean exists(long id);
    PageResponse<SkillResponse> list(int page, int size,String q,String category);
}



