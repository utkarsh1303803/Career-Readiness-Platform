package com.acropolis.careerplatform.analytics.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.Entity;
import java.time.LocalDate;

@Entity
public class TrainingEnrollment extends BaseEntity {
    public Long programId;
    public Long departmentId;
    public Long studentId;
    public String status;
}
