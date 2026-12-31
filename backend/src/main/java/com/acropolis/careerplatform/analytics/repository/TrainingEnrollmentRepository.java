package com.acropolis.careerplatform.analytics.repository;

import com.acropolis.careerplatform.analytics.entity.TrainingEnrollment;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface TrainingEnrollmentRepository extends JpaRepository<TrainingEnrollment,Long> {
    List<TrainingEnrollment> findByProgramId(long programId);
    Optional<TrainingEnrollment> findByProgramIdAndStudentId(long programId,long studentId);
    boolean existsByProgramId(long programId);
}
