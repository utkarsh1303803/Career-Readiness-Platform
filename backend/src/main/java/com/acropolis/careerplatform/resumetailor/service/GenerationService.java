package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.resumetailor.dto.Analysis;
import com.acropolis.careerplatform.resumetailor.entity.ResumeVersion;
import com.acropolis.careerplatform.resumetailor.repository.ResumeVersionRepository;
import com.acropolis.careerplatform.profile.repository.ResumeFileRepository;
import com.acropolis.careerplatform.internship.service.HiringService;
import com.acropolis.careerplatform.skill.repository.SkillRepository;
import com.fasterxml.jackson.databind.*;
import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static com.acropolis.careerplatform.resumetailor.entity.ResumeVersion.Status.*;

@Service
public class GenerationService {
    private final ResumeVersionRepository versions;
    private final ResumeFileRepository resumes;
    private final SkillRepository skills;
    private final HiringService hiring;
    private final ResumeAnalysisService analysis;
    private final SuggestionService suggestions;
    private final LayoutCheckedEditor editor;
    private final TransactionTemplate transaction;
    private final JdbcTemplate db;
    private final ObjectMapper mapper;
    private final ThreadPoolExecutor pool = new ThreadPoolExecutor(2,2,0L,TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(16),new ThreadPoolExecutor.AbortPolicy());

    public GenerationService(ResumeVersionRepository versions, ResumeFileRepository resumes, SkillRepository skills,
            HiringService hiring, ResumeAnalysisService analysis, SuggestionService suggestions, LayoutCheckedEditor editor,
            TransactionTemplate transaction, JdbcTemplate db, ObjectMapper mapper) {
        this.versions=versions;
        this.resumes=resumes;
        this.skills=skills;
        this.hiring=hiring;
        this.analysis=analysis;
        this.suggestions=suggestions;
        this.editor=editor;
        this.transaction=transaction;
        this.db=db;
        this.mapper=mapper;
    }

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    public void recoverInterruptedJobs() {
        db.update("update resume_version set status='FAILED', updated_at=now(), change_log=jsonb_build_object('message', 'Generation interrupted. Generate again.') where status='PENDING' and created_at < ?", java.sql.Timestamp.from(started));
    }
    private final java.time.Instant started=java.time.Instant.now();

    @PreDestroy
    void shutdown() { pool.shutdownNow(); }

    public record Ticket(long jobId,long versionId) {}
    public record Review(long versionId,int versionNumber,long internshipId,ResumeVersion.Status status,
                         JsonNode keywords,JsonNode review,BigDecimal coverageBefore,BigDecimal coverageAfter) {}

    public Ticket start(long owner,long jobId) {
        var job=hiring.match(owner,jobId).internship();
        var file=resumes.findByStudentId(owner).orElseThrow(() -> Documents.invalid("Upload a Word (.docx) resume first."));
        if (!file.filename.toLowerCase(Locale.ROOT).endsWith(".docx"))
            throw Documents.invalid("Upload a Word (.docx) resume to tailor it for this job.");
        ResumeVersion v=transaction.execute(tx -> {
            db.queryForObject("select id from users where id=? for update",Long.class,owner);
            int count=db.queryForObject("select count(*) from resume_version where student_id=? and created_at>now()-interval '1 hour'",Integer.class,owner);
            if (count>=10) throw new ResponseStatusException(TOO_MANY_REQUESTS,"Try again later.");
            var previous=versions.findFirstByStudentIdAndInternshipIdOrderByVersionNumberDesc(owner,jobId);
            var next=new ResumeVersion();
            next.studentId=owner;
            next.internshipId=jobId;
            next.versionNumber=previous.map(p -> p.versionNumber+1).orElse(1);
            next.baseRevision=file.revision;
            next.baseResumeId=file.getId();
            next.jdHash=KeywordClassifier.hash(ResumeAnalysisService.details(job));
            next.changeLog=mapper.createObjectNode().put("step","READING_RESUME");
            return versions.saveAndFlush(next);
        });
        try {
            pool.execute(() -> generate(v));
        } catch (RejectedExecutionException busy) {
            fail(v,"Generation queue full. Try again shortly.");
            throw new ResponseStatusException(SERVICE_UNAVAILABLE);
        }
        return new Ticket(v.getId(),v.getId());
    }

    private void fail(ResumeVersion v,String message) {
        db.update("update resume_version set status='FAILED',updated_at=now(),change_log=jsonb_build_object('message',cast(? as text)) where id=? and status='PENDING'",message,v.getId());
    }

    private void generate(ResumeVersion v) {
        try {
            var scan=analysis.analyze(v.studentId,v.internshipId,null);
            var a=scan.analysis();
            var file=resumes.findByStudentId(v.studentId).orElseThrow();
            if (!v.baseRevision.equals(a.revision()) || !file.revision.equals(a.revision()) || !v.jdHash.equals(a.jdHash())) {
                fail(v,"Resume or posting changed. Generate again.");
                return;
            }
            var categories=new TreeMap<String,String>(String.CASE_INSENSITIVE_ORDER);
            skills.findAll().forEach(s -> categories.put(s.getName(),s.getCategory()));
            v.keywords=mapper.valueToTree(a.keywords());
            if (a.coverageBefore()!=null) v.coverageBefore=BigDecimal.valueOf(a.coverageBefore());
            v.changeLog=mapper.createObjectNode().put("step","PREPARING_CHANGES");
            versions.saveAndFlush(v);
            var plan=suggestions.propose(file.contents,a,categories);
            var output=editor.build(file.contents,a,plan.requests(),Set.of(),categories);
            var review=mapper.createObjectNode().put("source",plan.source())
                .put("label",plan.source().equals("GROQ")?"AI suggestion":"Skills only")
                .put("step","REVIEW").put("trimmed",output.trimmed()).put("pages",output.preview().pages());
            review.put("skillSource",scan.ai()?"GROQ":"CATALOG");
            review.set("preferredSkills",mapper.valueToTree(scan.preferred()));
            var changes=review.putArray("changes");
            var added=new HashSet<String>();
            for (var change : output.result().changes()) {
                var node=changes.addObject();
                node.put("changeId",changes.size());
                node.put("section",change.request().section().name());
                node.put("paragraphId",change.request().paragraphId());
                node.put("originalText",change.before());
                node.put("newText",change.after());
                node.set("keywordsAdded",mapper.valueToTree(change.request().terms()));
                added.addAll(change.request().terms());
            }
            if (!a.keywords().isEmpty()) {
                long covered=a.keywords().stream().filter(k -> k.group()==Analysis.Group.PRESENT || added.contains(k.term())).count();
                v.coverageAfter=BigDecimal.valueOf(Math.round(10000.0*covered/a.keywords().size()),2);
            }
            v.changeLog=review;
            v.status=READY;
            versions.saveAndFlush(v);
        } catch (IOException | RuntimeException e) {
            fail(v,"Could not prepare changes. Check your Word resume and try again.");
        }
    }

    public Review review(long owner,long id) {
        return view(versions.findByIdAndStudentId(id,owner).orElseThrow(() -> new ResponseStatusException(NOT_FOUND)));
    }

    public Review latest(long owner,long jobId) {
        return view(versions.findFirstByStudentIdAndInternshipIdOrderByVersionNumberDesc(owner,jobId)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND)));
    }

    private Review view(ResumeVersion v) {
        return new Review(v.getId(),v.versionNumber,v.internshipId,v.status,v.keywords,v.changeLog,
            v.coverageBefore,v.coverageAfter);
    }
}
