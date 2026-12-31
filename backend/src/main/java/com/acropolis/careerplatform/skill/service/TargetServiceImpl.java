package com.acropolis.careerplatform.skill.service;

import com.acropolis.careerplatform.skill.dto.TargetDtos.*;
import com.acropolis.careerplatform.skill.repository.*;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Service
@Transactional(readOnly=true)
public class TargetServiceImpl implements TargetService {
    private final RoleProfileRepository roles;
    private final RoleSkillRepository requirements;

    public TargetServiceImpl(RoleProfileRepository roles, RoleSkillRepository requirements) {
        this.roles = roles;
        this.requirements = requirements;
    }

    public List<RoleResponse> roles() {
        return roles.findAllByOrderById().stream().map(r -> new RoleResponse(r.getId(),r.name)).toList();
    }

    public List<RequirementResponse> requirements(long roleId) {
        if (!roles.existsById(roleId)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return requirements.requirements(roleId);
    }
}
