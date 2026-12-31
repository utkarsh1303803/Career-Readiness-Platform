package com.acropolis.careerplatform.profile.repository;

import com.acropolis.careerplatform.profile.entity.Certification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface CertificationRepository extends JpaRepository<Certification, Long> {
    List<Certification> findByUserIdOrderById(long userId);
    Optional<Certification> findByIdAndUserId(long id, long userId);
}
