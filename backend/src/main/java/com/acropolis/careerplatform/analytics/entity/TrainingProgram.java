package com.acropolis.careerplatform.analytics.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.Entity;
import java.time.LocalDate;

@Entity
public class TrainingProgram extends BaseEntity {
    public Long departmentId;
    public Long skillId;
    public String title;
    public LocalDate starts;
    public LocalDate ends;
}
