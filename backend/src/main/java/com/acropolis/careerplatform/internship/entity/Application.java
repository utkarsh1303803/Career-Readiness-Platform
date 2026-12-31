package com.acropolis.careerplatform.internship.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import jakarta.persistence.*;
import com.acropolis.careerplatform.matching.dto.MatchDtos.MatchResponse;
import java.time.Instant;
import java.math.BigDecimal;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
public class Application extends BaseEntity {
    public Long internshipId;
    public Long studentId;
    public Long resumeVersionId;
    public String studentName;
    public String uploadedResumeName;
    public BigDecimal matchScore;
    @JdbcTypeCode(SqlTypes.JSON)
    public Evidence evidenceSnapshot;
    @JdbcTypeCode(SqlTypes.JSON)
    public Evaluation projectReview;
    @JdbcTypeCode(SqlTypes.JSON)
    public java.util.List<com.acropolis.careerplatform.profile.dto.ProfileDtos.ProjectResponse> projectSnapshot;
    @JdbcTypeCode(SqlTypes.JSON)
    public MatchResponse explanation;
    @JdbcTypeCode(SqlTypes.JSON)
    public com.acropolis.careerplatform.profile.dto.ProfileDtos.ResumeResponse resumeSnapshot;
    @Enumerated(EnumType.STRING)
    public Stage status = Stage.APPLIED;
    public String recruiterNote;
    public Instant appliedOn;
    public Instant changedOn;
}



