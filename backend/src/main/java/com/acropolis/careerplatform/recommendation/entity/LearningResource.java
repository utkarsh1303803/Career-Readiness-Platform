package com.acropolis.careerplatform.recommendation.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;

@Entity
public class LearningResource extends BaseEntity {
    public Long skillId;
    public Integer level;
    public String title;
    public String instructions;
    public Integer durationMinutes;
}
