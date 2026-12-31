package com.acropolis.careerplatform.internship.service;

import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import java.util.List;

public interface HiringService {
    CompanyResponse company(long owner);
    CompanyResponse saveCompany(long owner, CompanyRequest input);
    List<JobResponse> postings(long owner);
    JobResponse posting(long owner, long id);
    JobResponse create(long owner, JobRequest input);
    JobResponse edit(long owner, long id, JobRequest input);
    void delete(long owner, long id);
    JobResponse publish(long owner, long id, PostingRequest input);
    List<ApplicationResponse> candidates(long owner, long id);
    ApplicationResponse candidate(long owner, long id);
    void shortlist(long owner, long id, ShortlistRequest input);
    ApplicationResponse decide(long owner, long id, DecisionRequest input);
    List<ListingResponse> matches(long owner);
    ListingResponse match(long owner, long id);
    ApplicationResponse apply(long owner, long id,boolean attachResume,java.util.UUID uploadRevision,Long resumeVersionId);
    com.acropolis.careerplatform.profile.service.ResumeService.Download submittedResume(long owner,long id);
    List<ApplicationResponse> applications(long owner);
    void withdraw(long owner, long id);
}



