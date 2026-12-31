package com.acropolis.careerplatform.recommendation.repository;

import com.acropolis.careerplatform.recommendation.entity.Recommendation;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface RecommendationRepository extends JpaRepository<Recommendation,Long> {
    List<Recommendation> findByUserIdAndRoleId(long userId,long roleId);
    Optional<Recommendation> findByUserIdAndRoleIdAndResourceId(long userId,long roleId,long resourceId);
}
