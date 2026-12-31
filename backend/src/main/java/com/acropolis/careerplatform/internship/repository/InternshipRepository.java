package com.acropolis.careerplatform.internship.repository;

import com.acropolis.careerplatform.internship.entity.Internship;
import com.acropolis.careerplatform.internship.dto.HiringDtos.Posting;
import org.springframework.data.jpa.repository.*;
import jakarta.persistence.LockModeType;
import java.util.*;

public interface InternshipRepository extends JpaRepository<Internship,Long> {
    List<Internship> findByCompanyIdOrderByIdDesc(long companyId);
    List<Internship> findByStatusAndDeadlineGreaterThanEqual(Posting status,java.time.LocalDate today);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Internship> findLockedById(long id);
}
