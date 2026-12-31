package com.acropolis.careerplatform.internship.service;

import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import com.acropolis.careerplatform.internship.entity.*;
import com.acropolis.careerplatform.internship.repository.*;
import com.acropolis.careerplatform.matching.dto.MatchDtos.Requirement;
import com.acropolis.careerplatform.matching.service.MatchingEngine;
import com.acropolis.careerplatform.auth.service.AuthService;
import com.acropolis.careerplatform.profile.service.ProfileService;
import com.acropolis.careerplatform.skill.service.SkillService;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.ProjectResponse;
import java.util.*;
import java.math.BigDecimal;
import java.time.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional(readOnly=true)
public class HiringServiceImpl implements HiringService {
    private final CompanyRepository companies;
    private final InternshipRepository jobs;
    private final ApplicationRepository entries;
    private final MatchingEngine engine;
    private final ProfileService profiles;
    private final AuthService accounts;
    private final SkillService catalog;
    private final com.acropolis.careerplatform.profile.service.ResumeService documents;

    private final com.acropolis.careerplatform.resumetailor.service.ApplicationResume applicationResume;

    private final CandidateEvidence scoring;
    public HiringServiceImpl(CandidateEvidence scoring,com.acropolis.careerplatform.resumetailor.service.ApplicationResume applicationResume,CompanyRepository companies, InternshipRepository jobs, ApplicationRepository entries,
            MatchingEngine engine, ProfileService profiles, AuthService accounts, SkillService catalog,
            com.acropolis.careerplatform.profile.service.ResumeService documents) {
        this.applicationResume=applicationResume;
        this.scoring=scoring;
        this.documents=documents;
        this.companies = companies;
        this.jobs = jobs;
        this.entries = entries;
        this.engine = engine;
        this.profiles = profiles;
        this.accounts = accounts;
        this.catalog = catalog;
    }

    private ResponseStatusException missing() { return new ResponseStatusException(NOT_FOUND); }
    private void check(boolean valid) { if (!valid) throw new ResponseStatusException(CONFLICT); }
    private LocalDate today() { return LocalDate.now(ZoneId.of("Asia/Kolkata")); }

    private CompanyResponse describe(Company c) {
        return new CompanyResponse(c.getId(),c.name,c.domain,c.website,c.description,
            c.headquarters,c.companySize,c.careersUrl,c.hiringEmail);
    }

    public CompanyResponse company(long owner) {
        return companies.findByRecruiterId(owner).map(this::describe)
            .orElse(new CompanyResponse(null,"","","","","","","",""));
    }

    @Transactional
    public CompanyResponse saveCompany(long owner,CompanyRequest input) {
        var company = companies.findByRecruiterId(owner).orElseGet(Company::new);
        company.recruiterId = owner;
        company.name = input.name().strip();
        company.domain = input.domain().strip();
        company.website = input.website();
        company.description = input.description().strip();
        company.headquarters = input.headquarters() == null ? null : input.headquarters().strip();
        company.companySize = input.companySize();
        company.careersUrl = input.careersUrl();
        company.hiringEmail = input.hiringEmail();
        return describe(companies.save(company));
    }

    private JobResponse describe(Internship job) {
        var company = companies.findById(job.companyId).orElseThrow(this::missing);
        var names = catalog.names(job.requirements.stream().map(r -> r.skillId).toList());
        var requirements = job.requirements.stream()
            .map(r -> new Requirement(r.skillId,names.get(r.skillId),r.requirementType,r.minLevel)).toList();
        return new JobResponse(job.getId(),describe(company),job.title,job.description,job.location,
            job.mode,job.deadline,job.status,requirements,job.terms);
    }

    private Internship owned(long owner,long id,boolean lock) {
        var job = (lock ? jobs.findLockedById(id) : jobs.findById(id)).orElseThrow(this::missing);
        if (!job.companyId.equals(company(owner).id())) throw missing();
        return job;
    }

    public List<JobResponse> postings(long owner) {
        var id = company(owner).id();
        if (id == null) return List.of();
        return jobs.findByCompanyIdOrderByIdDesc(id).stream().map(this::describe).toList();
    }

    public JobResponse posting(long owner,long id) { return describe(owned(owner,id,false)); }

    @Transactional
    public JobResponse create(long owner,JobRequest input) {
        var job = new Internship();
        job.companyId = company(owner).id();
        check(job.companyId != null);
        return write(job,input);
    }

    @Transactional
    public JobResponse edit(long owner,long id,JobRequest input) {
        var job = owned(owner,id,true);
        check(job.status==Posting.DRAFT);
        job.requirements.clear();
        jobs.flush();
        return write(job,input);
    }

    private JobResponse write(Internship job,JobRequest input) {
        var ids = input.requirements().stream().map(RequirementRequest::skillId).toList();
        if (input.deadline().isBefore(today()) || catalog.names(ids).size()!=ids.size())
            throw new ResponseStatusException(BAD_REQUEST);
        job.title = input.title().strip();
        job.description = input.description();
        job.location = input.location();
        job.deadline = input.deadline();
        job.mode = input.mode();
        job.terms = input.terms();
        if (job.terms!=null && job.terms.branches()!=null && !job.terms.branches().isBlank()
            && Arrays.stream(job.terms.branches().split(",",-1)).anyMatch(s -> s.isBlank() || s.strip().length()>100))
            throw new ResponseStatusException(BAD_REQUEST);
        for (var inputSkill : input.requirements()) {
            var row = new InternshipSkill();
            row.internship = job;
            row.skillId = inputSkill.skillId();
            row.requirementType = inputSkill.requirementType();
            row.minLevel = inputSkill.minLevel();
            job.requirements.add(row);
        }
        return describe(jobs.saveAndFlush(job));
    }

    @Transactional
    public void delete(long owner,long id) {
        var job = owned(owner,id,true);
        check(job.status==Posting.DRAFT);
        jobs.delete(job);
    }

    @Transactional
    public JobResponse publish(long owner,long id,PostingRequest input) {
        var job = owned(owner,id,true);
        check((input.status()==Posting.OPEN && job.status!=Posting.OPEN && !job.deadline.isBefore(today()))
            || (input.status()==Posting.CLOSED && job.status==Posting.OPEN));
        job.status = input.status();
        return describe(job);
    }

    private boolean available(Internship job) {
        return job.status==Posting.OPEN && !job.deadline.isBefore(today());
    }

    public List<ListingResponse> matches(long owner) {
        var evidence = profiles.skills(owner);
        var profile = profiles.profile(owner);
        return jobs.findByStatusAndDeadlineGreaterThanEqual(Posting.OPEN,today()).stream()
            .map(this::describe).map(j -> new ListingResponse(j,engine.score(j.requirements(),evidence),Eligibility.issues(j.terms(),profile)))
            .sorted(Comparator.comparingDouble((ListingResponse r) -> r.match().score()).reversed()
                .thenComparing(r -> r.internship().id())).toList();
    }

    public ListingResponse match(long owner,long id) {
        var job = describe(jobs.findById(id).filter(this::available).orElseThrow(this::missing));
        return new ListingResponse(job,engine.score(job.requirements(),profiles.skills(owner)),
            Eligibility.issues(job.terms(),profiles.profile(owner)));
    }

    private ApplicationResponse view(Application a,JobResponse job,boolean details) {
        return view(a,job,details,details?scoring.context(job,List.of(a)):null);
    }

    private ApplicationResponse view(Application a,JobResponse job,boolean details,CandidateEvidence.Context context) {
        var withdrawn = a.status==Stage.WITHDRAWN;
        var evidence=withdrawn?null:a.evidenceSnapshot;
        List<ProjectResponse> work=List.of();
        if (!withdrawn && context!=null && (details || evidence==null)) {
            work=a.projectSnapshot!=null?a.projectSnapshot:a.resumeSnapshot!=null?a.resumeSnapshot.projects():
                context.legacyProjects().getOrDefault(a.studentId,List.of());
            if (evidence==null && a.explanation!=null) {
                evidence=scoring.evaluate(a,context,work,a.resumeSnapshot==null?List.of():a.resumeSnapshot.certifications(),true);
            }
        }
        return new ApplicationResponse(a.getId(),job,withdrawn ? "Withdrawn" : a.studentName,
            withdrawn ? null : a.explanation,a.status,a.recruiterNote,a.appliedOn,a.changedOn,
            details ? work : List.of(),
            !withdrawn && (a.resumeSnapshot!=null || a.uploadedResumeName!=null),
            withdrawn ? null : a.uploadedResumeName,details && !withdrawn ? a.resumeSnapshot : null,evidence,
            withdrawn || context==null ? null : a.projectReview);
    }

    private ApplicationResponse studentView(Application a) {
        return view(a,describe(jobs.findById(a.internshipId).orElseThrow(this::missing)),false);
    }

    @Transactional
    public ApplicationResponse apply(long owner,long id,boolean attachResume,UUID uploadRevision,Long resumeVersionId) {
        if (resumeVersionId!=null && (attachResume || uploadRevision!=null)) throw new ResponseStatusException(BAD_REQUEST);
        if(attachResume && uploadRevision!=null) throw new ResponseStatusException(BAD_REQUEST);
        var job = jobs.findLockedById(id).orElseThrow(this::missing);
        if (job.status==Posting.DRAFT) throw missing();
        check(available(job) && !entries.existsByStudentIdAndInternshipId(owner,id));
        if (!Eligibility.issues(job.terms,profiles.profile(owner)).isEmpty())
            throw new ResponseStatusException(UNPROCESSABLE_ENTITY);
        var posting = describe(job);
        var a = new Application();
        a.internshipId = id;
        a.studentId = owner;
        a.studentName = accounts.me(owner).name();
        if (attachResume) a.resumeSnapshot=profiles.resume(owner);
        a.explanation = engine.score(posting.requirements(),profiles.skills(owner));
        a.matchScore = BigDecimal.valueOf(a.explanation.score());
        a.appliedOn = a.changedOn = Instant.now();
        entries.saveAndFlush(a);
        if (resumeVersionId!=null) {
            a.uploadedResumeName=applicationResume.attach(owner,id,posting,resumeVersionId,a.getId());
            a.resumeVersionId=resumeVersionId;
        }
        if(uploadRevision!=null) a.uploadedResumeName=documents.attach(owner,uploadRevision,a.getId());
        a.projectSnapshot=a.resumeSnapshot!=null?a.resumeSnapshot.projects():profiles.projects(owner);
        a.evidenceSnapshot=scoring.evaluate(a,scoring.context(posting,List.of()),a.projectSnapshot,profiles.certifications(owner),false);
        return view(a,posting,false);
    }

    public List<ApplicationResponse> applications(long owner) {
        return entries.findByStudentIdOrderByIdDesc(owner).stream().map(this::studentView).toList();
    }

    @Transactional
    public void withdraw(long owner,long id) {
        var a = entries.findLockedById(id).filter(row -> row.studentId.equals(owner)).orElseThrow(this::missing);
        check(a.status==Stage.APPLIED || a.status==Stage.SHORTLISTED);
        a.status = Stage.WITHDRAWN;
        a.resumeSnapshot=null;
        a.evidenceSnapshot=null;
        a.projectReview=null;
        a.projectSnapshot=null;
        a.resumeVersionId=null;
        if(a.uploadedResumeName!=null) documents.withdraw(id);
        a.uploadedResumeName=null;
        a.changedOn = Instant.now();
    }

    public List<ApplicationResponse> candidates(long owner,long id) {
        var posting = posting(owner,id);
        var rows=entries.findByInternshipIdOrderByMatchScoreDescIdAsc(id);
        var context=scoring.context(posting,rows);
        return rows.stream().map(a -> view(a,posting,false,context)).toList();
    }

    public com.acropolis.careerplatform.profile.service.ResumeService.Download submittedResume(long owner,long id) {
        var a=entries.findById(id).orElseThrow(this::missing);
        owned(owner,a.internshipId,false);
        if(a.status==Stage.WITHDRAWN || a.uploadedResumeName==null) throw missing();
        return documents.submitted(id);
    }

    public ApplicationResponse candidate(long owner,long id) {
        var a = entries.findById(id).orElseThrow(this::missing);
        return view(a,posting(owner,a.internshipId),true);
    }

    @Transactional
    public void shortlist(long owner,long id,ShortlistRequest input) {
        owned(owner,id,false);
        var ids = input.applicationIds();
        if (new HashSet<>(ids).size()!=ids.size()) throw new ResponseStatusException(BAD_REQUEST);
        var selected = entries.findByInternshipIdAndIdInOrderByIdAsc(id,ids);
        if (selected.size()!=ids.size()) throw missing();
        check(selected.stream().allMatch(a -> a.status==Stage.APPLIED));
        var now = Instant.now();
        for (var a : selected) {
            a.status = Stage.SHORTLISTED;
            a.changedOn = now;
            a.recruiterNote = input.note()==null ? null : input.note().strip();
        }
    }

    @Transactional
    public ApplicationResponse decide(long owner,long id,DecisionRequest input) {
        var a = entries.findLockedById(id).orElseThrow(this::missing);
        var job = posting(owner,a.internshipId);
        check((a.status==Stage.APPLIED && input.status()==Stage.SHORTLISTED)
            || ((a.status==Stage.APPLIED || a.status==Stage.SHORTLISTED) && input.status()==Stage.REJECTED));
        a.status = input.status();
        a.recruiterNote = input.note();
        a.changedOn = Instant.now();
        return view(a,job,true);
    }
}





