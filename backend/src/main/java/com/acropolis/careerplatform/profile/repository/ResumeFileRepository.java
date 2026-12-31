package com.acropolis.careerplatform.profile.repository;

import com.acropolis.careerplatform.profile.entity.ResumeFile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ResumeFileRepository extends JpaRepository<ResumeFile,Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select f from ResumeFile f where f.studentId=?1 and f.revision=?2")
    Optional<ResumeFile> lockForImport(long owner,java.util.UUID revision);

    Optional<ResumeFile> findByStudentId(long id);
    Optional<ResumeFile> findByApplicationId(long id);
    void deleteByApplicationId(long id);
}
