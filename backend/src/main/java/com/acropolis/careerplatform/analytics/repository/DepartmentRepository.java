package com.acropolis.careerplatform.analytics.repository;

import com.acropolis.careerplatform.analytics.entity.Department;
import org.springframework.data.jpa.repository.*;
import java.util.*;

public interface DepartmentRepository extends JpaRepository<Department,Long> {
    List<Department> findByCollegeIdOrderByName(long collegeId);
    Optional<Department> findByIdAndCollegeId(long id,long collegeId);

    interface Gap {
        Long getDepartmentId(); Long getRoleId(); String getSkill();
        long getStudents(); long getAssessed(); long getBelowTarget(); long getMet();
    }
    interface Outcome { Long getDepartmentId(); String getStatus(); long getApplications(); }
    interface Student { Long getDepartmentId(); Long getStudentId(); String getStudent(); }
    @Query(value="select department_id as \"departmentId\", role_id as \"roleId\", skill, students, assessed, below_target as \"belowTarget\", met from college_gap where college_id=:owner and role_id=:roleId order by below_target desc, skill", nativeQuery=true)
    List<Gap> gaps(long owner,long roleId);
    @Query(value="select department_id as \"departmentId\", status, applications from college_outcome where college_id=:owner",nativeQuery=true)
    List<Outcome> outcomes(long owner);
    @Query(value="select department_id as \"departmentId\", student_id as \"studentId\", student from college_roster where college_id=:owner order by student",nativeQuery=true)
    List<Student> students(long owner);
}
