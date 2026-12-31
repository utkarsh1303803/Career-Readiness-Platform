package com.acropolis.careerplatform.skill.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;

@Entity
public class RoleSkill extends BaseEntity {
    public Long roleId;
    public Long skillId;
    public Integer minLevel;
    public String requirementType;
}
