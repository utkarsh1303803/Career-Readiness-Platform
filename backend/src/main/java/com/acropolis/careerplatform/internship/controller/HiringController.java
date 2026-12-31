package com.acropolis.careerplatform.internship.controller;

import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import java.util.List;
import com.acropolis.careerplatform.internship.service.HiringService;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.validation.Valid;
import java.security.Principal;

@RestController
@RequestMapping("/api/v1")
public class HiringController {
    private final HiringService service;
    public HiringController(HiringService service) { this.service = service; }

    @GetMapping("/companies/me")
    @PreAuthorize("hasRole('RECRUITER')")
    public CompanyResponse company(Principal user) {
        return service.company(Long.parseLong(user.getName()));
    }

    @PutMapping("/companies/me")
    @PreAuthorize("hasRole('RECRUITER')")
    public CompanyResponse saveCompany(Principal user, @Valid @RequestBody CompanyRequest input) {
        return service.saveCompany(Long.parseLong(user.getName()), input);
    }

    @GetMapping("/company/internships")
    @PreAuthorize("hasRole('RECRUITER')")
    public List<JobResponse> postings(Principal user) {
        return service.postings(Long.parseLong(user.getName()));
    }

    @GetMapping("/company/internships/{id}")
    @PreAuthorize("hasRole('RECRUITER')")
    public JobResponse posting(Principal user, @PathVariable long id) {
        return service.posting(Long.parseLong(user.getName()), id);
    }

    @PostMapping("/company/internships")
    @PreAuthorize("hasRole('RECRUITER')")
    @ResponseStatus(HttpStatus.CREATED)
    public JobResponse create(Principal user, @Valid @RequestBody JobRequest input) {
        return service.create(Long.parseLong(user.getName()), input);
    }

    @PutMapping("/company/internships/{id}")
    @PreAuthorize("hasRole('RECRUITER')")
    public JobResponse edit(Principal user, @PathVariable long id, @Valid @RequestBody JobRequest input) {
        return service.edit(Long.parseLong(user.getName()), id, input);
    }

    @DeleteMapping("/company/internships/{id}")
    @PreAuthorize("hasRole('RECRUITER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Principal user, @PathVariable long id) {
        service.delete(Long.parseLong(user.getName()), id);
    }

    @PatchMapping("/company/internships/{id}/status")
    @PreAuthorize("hasRole('RECRUITER')")
    public JobResponse publish(Principal user, @PathVariable long id, @Valid @RequestBody PostingRequest input) {
        return service.publish(Long.parseLong(user.getName()), id, input);
    }

    @GetMapping("/company/internships/{id}/candidates")
    @PreAuthorize("hasRole('RECRUITER')")
    public List<ApplicationResponse> candidates(Principal user, @PathVariable long id) {
        return service.candidates(Long.parseLong(user.getName()), id);
    }

    @GetMapping("/company/applications/{id}")
    @PreAuthorize("hasRole('RECRUITER')")
    public ApplicationResponse candidate(Principal user, @PathVariable long id) {
        return service.candidate(Long.parseLong(user.getName()), id);
    }

    @PatchMapping("/company/applications/{id}/status")
    @PreAuthorize("hasRole('RECRUITER')")
    public ApplicationResponse decide(Principal user, @PathVariable long id, @Valid @RequestBody DecisionRequest input) {
        return service.decide(Long.parseLong(user.getName()), id, input);
    }

    @PatchMapping("/company/internships/{id}/shortlist")
    @PreAuthorize("hasRole('RECRUITER')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void shortlist(Principal user,@PathVariable long id,@Valid @RequestBody ShortlistRequest input) {
        service.shortlist(Long.parseLong(user.getName()),id,input);
    }

    @GetMapping("/students/me/matches")
    @PreAuthorize("hasRole('STUDENT')")
    public List<ListingResponse> matches(Principal user) {
        return service.matches(Long.parseLong(user.getName()));
    }

    @GetMapping("/internships/{id}/match")
    @PreAuthorize("hasRole('STUDENT')")
    public ListingResponse match(Principal user, @PathVariable long id) {
        return service.match(Long.parseLong(user.getName()), id);
    }

    @PostMapping("/internships/{id}/applications")
    @PreAuthorize("hasRole('STUDENT')")
    @ResponseStatus(HttpStatus.CREATED)
    public ApplicationResponse apply(Principal user, @PathVariable long id,
            @RequestParam(defaultValue="false") boolean attachResume,@RequestParam(required=false) java.util.UUID uploadRevision,@RequestParam(required=false) Long resumeVersionId) {
        return service.apply(Long.parseLong(user.getName()), id,attachResume,uploadRevision,resumeVersionId);
    }

    @GetMapping("/students/me/applications")
    @PreAuthorize("hasRole('STUDENT')")
    public List<ApplicationResponse> applications(Principal user) {
        return service.applications(Long.parseLong(user.getName()));
    }

    @DeleteMapping("/applications/{id}")
    @PreAuthorize("hasRole('STUDENT')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void withdraw(Principal user, @PathVariable long id) {
        service.withdraw(Long.parseLong(user.getName()), id);
    }
}



