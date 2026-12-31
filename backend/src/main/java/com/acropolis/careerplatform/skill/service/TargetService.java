package com.acropolis.careerplatform.skill.service;

import com.acropolis.careerplatform.skill.dto.TargetDtos.*;
import java.util.List;

public interface TargetService {
    List<RoleResponse> roles();
    List<RequirementResponse> requirements(long roleId);
}
