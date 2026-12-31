package com.acropolis.careerplatform.analytics.repository;

import com.acropolis.careerplatform.analytics.entity.Roster;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface RosterRepository extends JpaRepository<Roster,Long> {
    List<Roster> findByDepartmentIdIn(Collection<Long> departments);
}
