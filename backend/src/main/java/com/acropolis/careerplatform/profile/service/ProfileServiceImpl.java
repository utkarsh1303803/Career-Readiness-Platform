package com.acropolis.careerplatform.profile.service;

import com.acropolis.careerplatform.profile.dto.ProfileDtos.*;
import java.util.List;
import com.acropolis.careerplatform.profile.entity.*;
import com.acropolis.careerplatform.profile.repository.*;
import com.acropolis.careerplatform.skill.service.SkillService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class ProfileServiceImpl implements ProfileService {
    private final StudentProfileRepository profile;
    private final StudentSkillRepository skills;
    private final ProjectRepository projects;
    private final CertificationRepository certifications;
    private final SkillService catalog;
    private final com.acropolis.careerplatform.skill.service.TargetService targets;
    private final com.acropolis.careerplatform.auth.service.AuthService accounts;

    public ProfileServiceImpl(StudentProfileRepository profile, StudentSkillRepository skills,
            ProjectRepository projects, CertificationRepository certifications, SkillService catalog,
            com.acropolis.careerplatform.skill.service.TargetService targets,
            com.acropolis.careerplatform.auth.service.AuthService accounts) {
        this.targets = targets;
        this.accounts = accounts;
        this.profile = profile;
        this.skills = skills;
        this.projects = projects;
        this.certifications = certifications;
        this.catalog = catalog;
    }

    private ProfileResponse map(StudentProfile row) {
        String goal = row.targetRoleId == null ? row.careerGoal : roleName(row.targetRoleId);
        return new ProfileResponse(row.department,row.rollNo,row.year,row.headline,goal,row.bio,
            row.institution,row.degree,row.graduationYear,row.targetRoleId,row.workMode,row.cgpa,row.tenthPercent,row.twelfthPercent,row.backlogs);
    }

    private String roleName(Long id) {
        return targets.roles().stream().filter(role -> role.id().equals(id)).findFirst()
            .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST)).name();
    }

    public ProfileResponse changeTarget(long owner,TargetRequest input) {
        var row=profile.findByUserId(owner).orElseGet(StudentProfile::new);
        row.userId=owner;
        row.targetRoleId=input.targetRoleId();
        row.careerGoal=roleName(row.targetRoleId);
        return map(profile.saveAndFlush(row));
    }

    @Transactional(readOnly=true)
    public ResumeResponse resume(long owner) {
        var user=accounts.me(owner);
        var p=profile(owner);
        var rows=skills(owner);
        var names=catalog.names(rows.stream().map(StudentSkillResponse::skillId).toList());
        var evidence=rows.stream().map(s -> new ResumeSkill(names.get(s.skillId()),
            s.level(),s.evidenceType(),s.declaredLevel())).toList();
        return new ResumeResponse(user.name(),user.email(),p.headline(),p.bio(),p.institution(),
            p.degree(),p.department(),p.year(),p.graduationYear(),p.careerGoal(),p.workMode(),
            evidence,projects(owner),certifications(owner));
    }

    @Transactional(readOnly = true)
    public ProfileResponse profile(long owner) {
        return map(profile.findByUserId(owner).orElseGet(StudentProfile::new));
    }

    public ProfileResponse saveProfile(long owner, ProfileRequest input) {
        var row = profile.findByUserId(owner).orElseGet(StudentProfile::new);
        row.userId = owner;
        row.department = input.department();
        row.rollNo = input.rollNo();
        row.year = input.year();
        row.headline = input.headline();
        row.institution=input.institution();
        row.degree=input.degree();
        row.graduationYear=input.graduationYear();
        row.workMode=input.workMode();
        row.cgpa=input.cgpa();
        row.tenthPercent=input.tenthPercent();
        row.twelfthPercent=input.twelfthPercent();
        row.backlogs=input.backlogs();
        row.targetRoleId=input.targetRoleId();
        row.careerGoal=row.targetRoleId==null ? input.careerGoal() : roleName(row.targetRoleId);
        row.bio = input.bio();
        return map(profile.saveAndFlush(row));
    }

    private StudentSkillResponse map(StudentSkill row) {
        return new StudentSkillResponse(row.getId(), row.skillId, row.level, row.evidenceType, row.assessedOn, row.declaredLevel);
    }

    @Transactional(readOnly = true)
    public List<StudentSkillResponse> skills(long owner) {
        return skills.findByUserIdOrderById(owner).stream().map(this::map).toList();
    }

    public void recordAssessment(long owner, long skillId, int level) {
        var row = skills.findByUserIdAndSkillId(owner, skillId).orElseGet(StudentSkill::new);
        row.userId = owner;
        row.skillId = skillId;
        row.level = level;
        row.evidenceType = "ASSESSED";
        row.assessedOn = java.time.LocalDate.now(java.time.ZoneOffset.UTC);
        skills.save(row);
    }

    private StudentSkill ownedStudentSkill(long owner, long id) {
        var row = skills.findByIdAndUserId(id, owner)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        if (!"SELF_DECLARED".equals(row.evidenceType)) throw new ResponseStatusException(CONFLICT);
        return row;
    }

    public void removeStudentSkill(long owner, long id) {
        skills.delete(ownedStudentSkill(owner, id));
    }

    public StudentSkillResponse saveStudentSkill(long owner, Long id, StudentSkillRequest input) {
        var row = id == null ? new StudentSkill() : ownedStudentSkill(owner, id);
        row.userId = owner;
        if (!catalog.exists(input.skillId()) || (id != null && !row.skillId.equals(input.skillId())))
            throw new ResponseStatusException(BAD_REQUEST);
        row.skillId = input.skillId();
        row.level = input.level();
        row.declaredLevel = input.level();
        return map(skills.saveAndFlush(row));
    }

    private ProjectResponse map(Project row) {
        return new ProjectResponse(row.getId(), row.title, row.description, row.link);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> projects(long owner) {
        return projects.findByUserIdOrderById(owner).stream().map(this::map).toList();
    }

    private Project ownedProject(long owner, long id) {
        var row = projects.findByIdAndUserId(id, owner)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        return row;
    }

    public void removeProject(long owner, long id) {
        projects.delete(ownedProject(owner, id));
    }

    public ProjectResponse saveProject(long owner, Long id, ProjectRequest input) {
        var row = id == null ? new Project() : ownedProject(owner, id);
        row.userId = owner;
        row.title = input.title();
        row.description = input.description();
        row.link = input.link();
        return map(projects.saveAndFlush(row));
    }

    private CertificationResponse map(Certification row) {
        return new CertificationResponse(row.getId(), row.title, row.issuer, row.issuedOn, row.link);
    }

    @Transactional(readOnly = true)
    public List<CertificationResponse> certifications(long owner) {
        return certifications.findByUserIdOrderById(owner).stream().map(this::map).toList();
    }

    private Certification ownedCertification(long owner, long id) {
        var row = certifications.findByIdAndUserId(id, owner)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        return row;
    }

    public void removeCertification(long owner, long id) {
        certifications.delete(ownedCertification(owner, id));
    }

    public CertificationResponse saveCertification(long owner, Long id, CertificationRequest input) {
        var row = id == null ? new Certification() : ownedCertification(owner, id);
        row.userId = owner;
        row.title = input.title();
        row.issuer = input.issuer();
        row.issuedOn = input.issuedOn();
        row.link = input.link();
        return map(certifications.saveAndFlush(row));
    }
}




