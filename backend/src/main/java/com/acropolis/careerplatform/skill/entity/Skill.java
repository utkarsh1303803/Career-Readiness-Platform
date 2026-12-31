package com.acropolis.careerplatform.skill.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "skills")
public class Skill extends BaseEntity {
    private String name;
    private String category;
    private String taxonomyCode;

    public void update(String name,String category,String code) {
        this.name=name;
        this.category=category;
        this.taxonomyCode=code;
    }

    public String getName() { return name; }
    public String getCategory() { return category; }
    public String getTaxonomyCode() { return taxonomyCode; }
}

