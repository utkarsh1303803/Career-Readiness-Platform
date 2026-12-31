package com.acropolis.careerplatform.profile.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name="project")
public class Project extends BaseEntity {
    public Long userId;
    public String title;
    public String description;
    public String link;
}
