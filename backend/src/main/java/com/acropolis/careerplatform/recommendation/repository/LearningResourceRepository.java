package com.acropolis.careerplatform.recommendation.repository;

import com.acropolis.careerplatform.recommendation.entity.LearningResource;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface LearningResourceRepository extends JpaRepository<LearningResource,Long> {
    List<LearningResource> findBySkillIdInOrderByLevel(Collection<Long> skillIds);
}
