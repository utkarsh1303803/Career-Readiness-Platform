package com.acropolis.careerplatform.profile.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name="certification")
public class Certification extends BaseEntity {
    public Long userId;
    public String title;
    public String issuer;
    public LocalDate issuedOn;
    public String link;
}
