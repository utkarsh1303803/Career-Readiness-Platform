package com.acropolis.careerplatform.analytics.repository;

import com.acropolis.careerplatform.analytics.entity.TrainingProgram;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface TrainingProgramRepository extends JpaRepository<TrainingProgram,Long> {
    List<TrainingProgram> findByDepartmentIdInOrderByIdDesc(Collection<Long> departments);
}
