package com.acropolis.careerplatform.internship.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import jakarta.persistence.*;

@Entity
public class Company extends BaseEntity {
    public Long recruiterId;
    public String name;
    public String domain;
    public String website;
    public String description;
    public String headquarters;
    public String companySize;
    public String careersUrl;
    public String hiringEmail;
}

