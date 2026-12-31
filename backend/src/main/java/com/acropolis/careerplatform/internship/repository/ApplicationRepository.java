package com.acropolis.careerplatform.internship.repository;

import com.acropolis.careerplatform.internship.entity.Application;
import com.acropolis.careerplatform.internship.dto.HiringDtos.Posting;
import org.springframework.data.jpa.repository.*;
import jakarta.persistence.LockModeType;
import java.util.*;

public interface ApplicationRepository extends JpaRepository<Application,Long> {
    List<Application> findByStudentIdOrderByIdDesc(long studentId);
    List<Application> findByInternshipIdOrderByMatchScoreDescIdAsc(long internshipId);
    boolean existsByStudentIdAndInternshipId(long studentId,long internshipId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Application> findLockedById(long id);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<Application> findByInternshipIdAndIdInOrderByIdAsc(long internshipId,Collection<Long> ids);
}

