package com.acropolis.careerplatform.resumetailor.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
public class ResumeVersion extends BaseEntity {
    public enum Status { PENDING, READY, FAILED }
    public Long studentId;
    public Long internshipId;
    public Long baseResumeId;
    public UUID baseRevision;
    public String jdHash;
    public int versionNumber;
    @Enumerated(EnumType.STRING)
    public Status status = Status.PENDING;
    public String fileUrl;
    public String pdfUrl;
    @JdbcTypeCode(SqlTypes.JSON)
    public JsonNode changeLog = JsonNodeFactory.instance.arrayNode();
    @JdbcTypeCode(SqlTypes.JSON)
    public JsonNode keywords = JsonNodeFactory.instance.arrayNode();
    public BigDecimal coverageBefore;
    public BigDecimal coverageAfter;
}
