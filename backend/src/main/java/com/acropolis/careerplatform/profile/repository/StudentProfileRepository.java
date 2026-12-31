package com.acropolis.careerplatform.profile.repository;

import com.acropolis.careerplatform.profile.entity.StudentProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, Long> {
    Optional<StudentProfile> findByUserId(long userId);
}
