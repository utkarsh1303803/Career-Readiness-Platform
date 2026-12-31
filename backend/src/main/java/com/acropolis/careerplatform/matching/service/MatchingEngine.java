package com.acropolis.careerplatform.matching.service;

import com.acropolis.careerplatform.matching.dto.MatchDtos.*;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.StudentSkillResponse;
import java.util.List;

public interface MatchingEngine {
    MatchResponse score(List<Requirement> requirements,List<StudentSkillResponse> skills);
}
