package com.acropolis.careerplatform.internship.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.*;

@Entity
public class Internship extends BaseEntity {
    public Long companyId;
    public String title;
    public String description;
    public String location;
    @Enumerated(EnumType.STRING)
    public Mode mode;
    public LocalDate deadline;
    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.JSON)
    public Terms terms;
    @Enumerated(EnumType.STRING)
    public Posting status = Posting.DRAFT;

    @OneToMany(mappedBy="internship",cascade=CascadeType.ALL,orphanRemoval=true)
    @OrderBy("id")
    public List<InternshipSkill> requirements = new ArrayList<>();
}

