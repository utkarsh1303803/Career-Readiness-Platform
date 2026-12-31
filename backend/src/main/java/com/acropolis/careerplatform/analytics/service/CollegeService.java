package com.acropolis.careerplatform.analytics.service;

import com.acropolis.careerplatform.analytics.dto.CollegeDtos.*;
import java.util.List;

public interface CollegeService {
    List<DepartmentResponse> departments(Long owner);
    DepartmentResponse create(DepartmentRequest input);
    List<MemberResponse> roster();
    MemberResponse assign(MemberRequest input);
    void revoke(long id);
    List<StudentResponse> students(long owner);
    List<GapResponse> gaps(long owner,long roleId,Long departmentId);
    List<ReadinessResponse> readiness(long owner,long roleId);
    List<OutcomeResponse> outcomes(long owner);
    List<ProgramResponse> programs(long owner);
    ProgramResponse save(long owner,Long id,TrainingRequest input);
    void remove(long owner,long id);
    void enroll(long owner,long id,EnrollmentRequest input);
    String csv(long owner,String type,long roleId);
}
