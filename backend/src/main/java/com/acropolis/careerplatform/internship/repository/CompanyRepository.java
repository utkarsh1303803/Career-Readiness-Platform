package com.acropolis.careerplatform.internship.repository;

import com.acropolis.careerplatform.internship.entity.Company;
import com.acropolis.careerplatform.internship.dto.HiringDtos.Posting;
import org.springframework.data.jpa.repository.*;
import jakarta.persistence.LockModeType;
import java.util.*;

public interface CompanyRepository extends JpaRepository<Company,Long> {
    Optional<Company> findByRecruiterId(long recruiterId);
}
