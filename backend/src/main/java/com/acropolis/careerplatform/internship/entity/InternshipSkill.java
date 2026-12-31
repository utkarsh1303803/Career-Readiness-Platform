package com.acropolis.careerplatform.internship.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import jakarta.persistence.*;
import com.acropolis.careerplatform.matching.dto.MatchDtos.Kind;

@Entity
public class InternshipSkill extends BaseEntity {
    @ManyToOne(fetch=FetchType.LAZY)
    public Internship internship;
    public Long skillId;
    @Enumerated(EnumType.STRING)
    public Kind requirementType;
    public int minLevel;
}
