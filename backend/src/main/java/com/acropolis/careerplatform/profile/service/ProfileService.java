package com.acropolis.careerplatform.profile.service;

import com.acropolis.careerplatform.profile.dto.ProfileDtos.*;
import java.util.List;

public interface ProfileService {
    void recordAssessment(long owner, long skillId, int level);
    ResumeResponse resume(long owner);
    ProfileResponse changeTarget(long owner,TargetRequest input);
    ProfileResponse profile(long owner);
    ProfileResponse saveProfile(long owner, ProfileRequest input);
    List<StudentSkillResponse> skills(long owner);
    StudentSkillResponse saveStudentSkill(long owner, Long id, StudentSkillRequest input);
    void removeStudentSkill(long owner, long id);
    List<ProjectResponse> projects(long owner);
    ProjectResponse saveProject(long owner, Long id, ProjectRequest input);
    void removeProject(long owner, long id);
    List<CertificationResponse> certifications(long owner);
    CertificationResponse saveCertification(long owner, Long id, CertificationRequest input);
    void removeCertification(long owner, long id);
}


