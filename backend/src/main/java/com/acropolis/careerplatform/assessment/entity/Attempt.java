package com.acropolis.careerplatform.assessment.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.List;
import java.time.Instant;

@Entity
public class Attempt extends BaseEntity {
    public Long userId;
    public Long skillId;
    @ManyToOne(fetch = FetchType.EAGER)
    public Assessment assessment;
    @JdbcTypeCode(SqlTypes.JSON)
    public List<Integer> answers;
    public Instant startedAt;
    public Instant deadline;
    public Instant submittedAt;
    public Double score;
    public Integer levelAwarded;
}
