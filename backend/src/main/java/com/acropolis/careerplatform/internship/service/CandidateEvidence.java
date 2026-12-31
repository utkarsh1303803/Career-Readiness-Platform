package com.acropolis.careerplatform.internship.service;

import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import com.acropolis.careerplatform.internship.entity.Application;
import com.acropolis.careerplatform.matching.dto.MatchDtos.Item;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.*;
import com.acropolis.careerplatform.profile.service.ResumeService;
import com.acropolis.careerplatform.resumetailor.service.Documents;
import com.acropolis.careerplatform.resumetailor.service.KeywordClassifier;
import com.acropolis.careerplatform.skill.repository.SkillRepository;
import com.acropolis.careerplatform.profile.repository.ProjectRepository;
import java.util.*;
import java.util.function.ToDoubleFunction;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CandidateEvidence {
    private final KeywordClassifier keywords;
    private final ResumeService files;

    private final SkillRepository catalog;
    private final ProjectRepository projectRows;
    public CandidateEvidence(KeywordClassifier keywords,ResumeService files,SkillRepository catalog,ProjectRepository projectRows) {
        this.catalog=catalog;
        this.projectRows=projectRows;
        this.keywords=keywords;
        this.files=files;
    }

    private static double round(double n) { return Math.round(n*10)/10.0; }

    private static Factor factor(String name,int max,List<Item> items,ToDoubleFunction<Item> credit) {
        double weight=0, earned=0;
        var matches=new ArrayList<String>();
        for (var i:items) {
            double value=Math.max(0,Math.min(1,credit.applyAsDouble(i)));
            weight+=i.weight();
            earned+=value*i.weight();
            if (value>0) matches.add(i.skill());
        }
        return new Factor(name,max,weight==0?0:round(max*earned/weight),matches);
    }

    private Set<String> terms(String text,Set<String> names) {
        if (text.isBlank()) return Set.of();
        return new HashSet<>(keywords.extract(0,text,names).terms());
    }

    record Context(Set<String> keywords,Map<Long,List<ProjectResponse>> legacyProjects) {}

    Context context(JobResponse job,List<Application> rows) {
        var owners=rows.stream().filter(a->a.status!=Stage.WITHDRAWN && a.evidenceSnapshot==null &&
            a.resumeSnapshot==null && a.projectSnapshot==null).map(a->a.studentId).toList();
        var projects=new HashMap<Long,List<ProjectResponse>>();
        if (!owners.isEmpty()) {
            for (var p:projectRows.findByUserIdInOrderById(owners)) {
                projects.computeIfAbsent(p.userId,key->new ArrayList<>())
                    .add(new ProjectResponse(p.getId(),p.title,p.description,p.link));
            }
        }
        var names=new HashSet<String>();
        catalog.findAll().forEach(skill->names.add(skill.getName()));
        return new Context(terms(job.description(),names),projects);
    }

    public Evidence evaluate(Application a,Context context,List<ProjectResponse> projects,
                             List<CertificationResponse> certificates,boolean legacy) {
        var items=a.explanation.items();
        var names=items.stream().map(Item::skill).collect(Collectors.toSet());
        String work=projects.stream().map(p->p.title()+" "+Objects.toString(p.description(),""))
            .collect(Collectors.joining("\n"));
        String cert=certificates.stream().map(CertificationResponse::title).collect(Collectors.joining("\n"));
        var projectTerms=terms(work,names);
        var certTerms=terms(cert,names);
        String text="",state="Not attached";
        if (a.uploadedResumeName!=null) {
            try {
                var file=files.submitted(a.getId());
                text=Documents.jobText(file.filename(),file.data());
                state="Submitted file";
            } catch (ResponseStatusException unavailable) {
                state="Text unavailable";
            }
        } else if (a.resumeSnapshot!=null) {
            var cv=a.resumeSnapshot;
            text=String.join("\n",Objects.toString(cv.headline(),""),Objects.toString(cv.bio(),""),
                cv.skills().stream().map(ResumeSkill::name).collect(Collectors.joining("\n")),work,cert);
            state="Profile resume";
        }
        names.addAll(context.keywords());
        var resumeTerms=terms(text,names);
        var jd=new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
        jd.addAll(names);

        var hits=jd.stream().filter(resumeTerms::contains).toList();
        var factors=List.of(
            factor("Assessments",25,items,i->"ASSESSED".equals(i.evidenceType())?i.coverage():0),
            factor("Projects",30,items,i->projectTerms.contains(i.skill())?1:0),
            new Factor("Resume",25,jd.isEmpty()?0:round(25.0*hits.size()/jd.size()),hits),
            factor("Certifications",10,items,i->certTerms.contains(i.skill())?1:0),
            factor("Skill evidence",10,items,Item::coverage));
        return new Evidence(round(factors.stream().mapToDouble(Factor::points).sum()),factors,state,jd.size(),legacy);
    }
}
