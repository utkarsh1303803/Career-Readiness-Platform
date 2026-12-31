package com.acropolis.careerplatform.profile.repository;

import com.acropolis.careerplatform.profile.entity.StudentSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface StudentSkillRepository extends JpaRepository<StudentSkill, Long> {
    List<StudentSkill> findByUserIdOrderById(long userId);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<StudentSkill> findByUserIdAndSkillId(long userId, long skillId);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<StudentSkill> findByIdAndUserId(long id, long userId);
}

