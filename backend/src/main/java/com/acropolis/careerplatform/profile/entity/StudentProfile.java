package com.acropolis.careerplatform.profile.entity;

import com.acropolis.careerplatform.common.entity.BaseEntity;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name="student_profile")
public class StudentProfile extends BaseEntity {
    public Long userId;
    public String department;
    public String rollNo;
    public Integer year;
    public String headline;
    public String careerGoal;
    public String bio;
    public String degree;
    public String institution;
    public Integer graduationYear;
    public Long targetRoleId;
    public String workMode;
    public java.math.BigDecimal cgpa, tenthPercent, twelfthPercent;
    public Integer backlogs;
}


