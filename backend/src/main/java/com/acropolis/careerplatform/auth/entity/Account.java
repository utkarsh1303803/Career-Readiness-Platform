package com.acropolis.careerplatform.auth.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class Account extends BaseEntity {
    public String name;
    public String email;
    public String passwordHash;
    @Column(insertable=false,updatable=false)
    public long sessionVersion;
    @Enumerated(EnumType.STRING)
    public Role role = Role.STUDENT;
    public boolean active = true;
}
