package com.acropolis.careerplatform.auth.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.Entity;
import java.time.Instant;

@Entity
public class RefreshToken extends BaseEntity {
    public Long userId;
    public String tokenHash;
    public Instant expiresAt;
}
