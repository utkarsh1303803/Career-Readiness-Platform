package com.acropolis.careerplatform.profile.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name="student_skill")
public class StudentSkill extends BaseEntity {
    public Long userId;
    public Long skillId;
    public Integer level;
    public Integer declaredLevel;
    public String evidenceType = "SELF_DECLARED";
    public LocalDate assessedOn;
}

