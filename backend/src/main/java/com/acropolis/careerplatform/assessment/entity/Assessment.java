package com.acropolis.careerplatform.assessment.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.List;
import com.acropolis.careerplatform.assessment.dto.QuizDtos.Question;

@Entity
public class Assessment extends BaseEntity {
    public Long skillId;
    public String title;
    public int durationMinutes;
    @JdbcTypeCode(SqlTypes.JSON)
    public List<Question> questions;
    public boolean active = true;
}
