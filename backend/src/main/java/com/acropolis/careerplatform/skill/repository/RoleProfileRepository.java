package com.acropolis.careerplatform.skill.repository;

import com.acropolis.careerplatform.skill.entity.RoleProfile;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface RoleProfileRepository extends JpaRepository<RoleProfile,Long> {
    List<RoleProfile> findAllByOrderById();
}
