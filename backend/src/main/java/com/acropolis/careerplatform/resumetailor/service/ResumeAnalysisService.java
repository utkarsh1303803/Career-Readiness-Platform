package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.internship.service.HiringService;
import com.acropolis.careerplatform.profile.repository.ResumeFileRepository;
import com.acropolis.careerplatform.profile.service.ProfileService;
import com.acropolis.careerplatform.resumetailor.dto.Analysis;
import com.acropolis.careerplatform.skill.repository.SkillRepository;
import java.util.TreeMap;
import com.acropolis.careerplatform.internship.dto.HiringDtos.JobResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ResumeAnalysisService {
    private final HiringService hiring;
    private final ProfileService profiles;
    private final ResumeFileRepository files;
    private final SkillRepository skills;
    private final KeywordClassifier classifier;

    private final JobSkills extraction;
    public ResumeAnalysisService(JobSkills extraction,HiringService hiring, ProfileService profiles, ResumeFileRepository files,
            SkillRepository skills, KeywordClassifier classifier) {
        this.extraction=extraction;
        this.hiring=hiring;
        this.profiles=profiles;
        this.files=files;
        this.skills=skills;
        this.classifier=classifier;
    }

    static String details(JobResponse job) {
        var details = new StringBuilder(job.description());
        job.requirements().forEach(r -> details.append('\n').append(r.skill()));
        return details.toString();
    }
    record Scan(Analysis analysis,java.util.Set<String> preferred,boolean ai) {}

    public Scan analyze(long studentId,long internshipId,com.fasterxml.jackson.databind.JsonNode saved) {
        var job = hiring.match(studentId, internshipId).internship();
        var file = files.findByStudentId(studentId)
            .orElseThrow(() -> Documents.invalid("Upload a Word (.docx) resume first."));
        var resume = Documents.resume(file.filename,file.contents);
        var catalog = new TreeMap<String,Long>(String.CASE_INSENSITIVE_ORDER);
        skills.findAll().forEach(s -> catalog.put(s.getName(),s.getId()));
        JobSkills.Result scan;
        if (saved==null) {
            scan=extraction.extract(internshipId,job.description(),job.requirements().stream().map(r->r.skill()).toList(),catalog.keySet());
        } else {
            var terms=new java.util.ArrayList<String>();
            saved.forEach(k->terms.add(k.path("term").asText()));
            scan=new JobSkills.Result(new KeywordClassifier.Description(KeywordClassifier.hash(details(job)),terms),java.util.Set.of(),false);
        }
        var jd=scan.description();
        var keywords = classifier.classify(jd,catalog,resume,profiles.resume(studentId));
        long present = keywords.stream().filter(k -> k.group()==Analysis.Group.PRESENT).count();
        Double coverage = keywords.isEmpty() ? null : Math.round(10000.0*present/keywords.size())/100.0;
        return new Scan(new Analysis(file.getId(),file.revision,jd.hash(),resume.spans(),keywords,coverage),scan.preferred(),scan.ai());
    }
}
