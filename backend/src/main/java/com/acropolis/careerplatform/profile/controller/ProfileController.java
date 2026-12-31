package com.acropolis.careerplatform.profile.controller;

import com.acropolis.careerplatform.profile.dto.ProfileDtos.*;
import java.util.List;
import com.acropolis.careerplatform.profile.service.ProfileService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/students/me")
@PreAuthorize("hasRole('STUDENT')")
public class ProfileController {
    private final ProfileService service;

    public ProfileController(ProfileService service) { this.service = service; }

    private long owner(Principal user) { return Long.parseLong(user.getName()); }

    @ExceptionHandler(DataIntegrityViolationException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public void duplicate() {}

    @GetMapping("/cv")
    public ResumeResponse resume(Principal user) { return service.resume(owner(user)); }

    @PatchMapping("/profile/target")
    public ProfileResponse changeTarget(Principal user,@Valid @RequestBody TargetRequest input) {
        return service.changeTarget(owner(user),input);
    }

    @GetMapping("/profile")
    public ProfileResponse profile(Principal user) {
        return service.profile(owner(user));
    }

    @PutMapping("/profile")
    public ProfileResponse updateProfile(Principal user, @Valid @RequestBody ProfileRequest input) {
        return service.saveProfile(owner(user), input);
    }

    @GetMapping("/skills")
    public List<StudentSkillResponse> skills(Principal user) {
        return service.skills(owner(user));
    }

    @PostMapping("/skills")
    @ResponseStatus(HttpStatus.CREATED)
    public StudentSkillResponse addStudentSkill(Principal user, @Valid @RequestBody StudentSkillRequest input) {
        return service.saveStudentSkill(owner(user), null, input);
    }

    @DeleteMapping("/skills/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeStudentSkill(Principal user, @PathVariable long id) {
        service.removeStudentSkill(owner(user), id);
    }

    @PutMapping("/skills/{id}")
    public StudentSkillResponse updateStudentSkill(Principal user, @PathVariable long id, @Valid @RequestBody StudentSkillRequest input) {
        return service.saveStudentSkill(owner(user), id, input);
    }

    @GetMapping("/projects")
    public List<ProjectResponse> projects(Principal user) {
        return service.projects(owner(user));
    }

    @PostMapping("/projects")
    @ResponseStatus(HttpStatus.CREATED)
    public ProjectResponse addProject(Principal user, @Valid @RequestBody ProjectRequest input) {
        return service.saveProject(owner(user), null, input);
    }

    @DeleteMapping("/projects/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeProject(Principal user, @PathVariable long id) {
        service.removeProject(owner(user), id);
    }

    @PutMapping("/projects/{id}")
    public ProjectResponse updateProject(Principal user, @PathVariable long id, @Valid @RequestBody ProjectRequest input) {
        return service.saveProject(owner(user), id, input);
    }

    @GetMapping("/certifications")
    public List<CertificationResponse> certifications(Principal user) {
        return service.certifications(owner(user));
    }

    @PostMapping("/certifications")
    @ResponseStatus(HttpStatus.CREATED)
    public CertificationResponse addCertification(Principal user, @Valid @RequestBody CertificationRequest input) {
        return service.saveCertification(owner(user), null, input);
    }

    @DeleteMapping("/certifications/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeCertification(Principal user, @PathVariable long id) {
        service.removeCertification(owner(user), id);
    }

    @PutMapping("/certifications/{id}")
    public CertificationResponse updateCertification(Principal user, @PathVariable long id, @Valid @RequestBody CertificationRequest input) {
        return service.saveCertification(owner(user), id, input);
    }
}


