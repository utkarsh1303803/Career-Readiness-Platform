package com.acropolis.careerplatform.profile.repository;

import com.acropolis.careerplatform.profile.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByUserIdInOrderById(Collection<Long> ids);
    List<Project> findByUserIdOrderById(long userId);
    Optional<Project> findByIdAndUserId(long id, long userId);
}
