package com.acropolis.careerplatform.analytics.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.Entity;
import java.time.LocalDate;

@Entity
public class Department extends BaseEntity {
    public Long collegeId;
    public String name;
    public String programme;
}
