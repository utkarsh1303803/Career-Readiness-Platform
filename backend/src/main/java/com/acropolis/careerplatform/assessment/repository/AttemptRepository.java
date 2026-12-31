package com.acropolis.careerplatform.assessment.repository;

import java.util.*;
import org.springframework.data.jpa.repository.*;
import jakarta.persistence.LockModeType;
import com.acropolis.careerplatform.assessment.entity.*;

public interface AttemptRepository extends JpaRepository<Attempt,Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Attempt> findByIdAndUserId(long id,long userId);
    Optional<Attempt> findByUserIdAndSkillIdAndSubmittedAtIsNull(long userId,long skillId);
    @EntityGraph(attributePaths="assessment")
    List<Attempt> findByUserIdOrderByIdDesc(long userId);
    @Query("select a.id from Attempt a where a.submittedAt is null and a.deadline <= CURRENT_TIMESTAMP")
    List<Long> expired();
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Attempt> findByIdAndSubmittedAtIsNull(long id);
}
