package com.acropolis.careerplatform.profile.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.Entity;
import java.util.UUID;

@Entity
public class ResumeFile extends BaseEntity {
    public Long studentId;
    public Long applicationId;
    public UUID revision;
    public String filename;
    public byte[] contents;
}
