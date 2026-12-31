package com.acropolis.careerplatform.assessment.repository;

import java.util.*;
import org.springframework.data.jpa.repository.*;
import jakarta.persistence.LockModeType;
import com.acropolis.careerplatform.assessment.entity.*;

public interface AssessmentRepository extends JpaRepository<Assessment,Long> {
    List<Assessment> findByActiveTrueOrderById();
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Assessment> findByIdAndActiveTrue(long id);
}
