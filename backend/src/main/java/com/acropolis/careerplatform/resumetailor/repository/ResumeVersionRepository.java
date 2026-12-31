package com.acropolis.careerplatform.resumetailor.repository;

import com.acropolis.careerplatform.resumetailor.entity.ResumeVersion;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResumeVersionRepository extends JpaRepository<ResumeVersion, Long> {
    Optional<ResumeVersion> findByIdAndStudentId(long id, long studentId);
    Optional<ResumeVersion> findFirstByStudentIdAndInternshipIdOrderByVersionNumberDesc(long studentId, long internshipId);
}
