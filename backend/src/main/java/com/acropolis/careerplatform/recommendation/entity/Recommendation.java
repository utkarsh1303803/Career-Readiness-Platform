package com.acropolis.careerplatform.recommendation.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;
import com.acropolis.careerplatform.recommendation.dto.PlanDtos.Status;

@Entity
public class Recommendation extends BaseEntity {
    public Long userId;
    public Long roleId;
    public Long resourceId;
    @Enumerated(EnumType.STRING)
    public Status status;
}
