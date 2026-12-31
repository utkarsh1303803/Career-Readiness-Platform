package com.acropolis.careerplatform.skill.repository;

import com.acropolis.careerplatform.skill.entity.RoleSkill;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface RoleSkillRepository extends JpaRepository<RoleSkill,Long> {
    void deleteByRoleId(long roleId);
    @Query("select new com.acropolis.careerplatform.skill.dto.TargetDtos$RequirementResponse(r.skillId,s.name,r.minLevel,r.requirementType) " +
           "from RoleSkill r join Skill s on r.skillId=s.id where r.roleId=:roleId order by r.skillId")
    List<com.acropolis.careerplatform.skill.dto.TargetDtos.RequirementResponse> requirements(long roleId);
}

