package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import com.acropolis.careerplatform.resumetailor.repository.ResumeVersionRepository;
import com.acropolis.careerplatform.resumetailor.service.WordEditor.Request;
import com.acropolis.careerplatform.profile.repository.ResumeFileRepository;
import com.acropolis.careerplatform.profile.service.ProfileService;
import com.acropolis.careerplatform.skill.repository.SkillRepository;
import com.acropolis.careerplatform.internship.service.HiringService;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.math.BigDecimal;
import java.util.*;
import java.io.IOException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
public class ReviewService {
    public record Decision(Set<Integer> acceptedChangeIds, Set<Integer> projectConfirmations, Set<String> selectedSkills, Set<String> selfDeclared) {}
    public record Document(String name, byte[] bytes) {}
    public record Card(long internshipId,long versionId,String status,boolean finalized,int versionNumber) {}
    private final ResumeVersionRepository versions;
    private final ResumeFileRepository files;
    private final ResumeAnalysisService analyzer;
    private final ProfileService profiles;
    private final HiringService hiring;
    private final SkillRepository skills;
    private final LayoutCheckedEditor editor;
    private final JdbcTemplate db;

    public ReviewService(ResumeVersionRepository versions, ResumeFileRepository files, ResumeAnalysisService analyzer,
            ProfileService profiles, HiringService hiring, SkillRepository skills, LayoutCheckedEditor editor, JdbcTemplate db) {
        this.versions=versions;
        this.files=files;
        this.analyzer=analyzer;
        this.profiles=profiles;
        this.hiring=hiring;
        this.skills=skills;
        this.editor=editor;
        this.db=db;
    }

    public List<Card> cards(long owner) {
        return db.query("""
            SELECT v.internship_id,v.id,v.status,d.version_id IS NOT NULL,v.version_number
            FROM resume_version v JOIN resume_file f ON f.id=v.base_resume_id AND f.revision=v.base_revision
            LEFT JOIN tailored_document d ON d.version_id=v.id
            WHERE v.student_id=? ORDER BY v.internship_id,v.version_number DESC
            """,(rs,n)->new Card(rs.getLong(1),rs.getLong(2),rs.getString(3),rs.getBoolean(4),rs.getInt(5)),owner);
    }

    @Transactional
    public void approve(long owner,long id,Decision decision) {
        var locked=db.queryForList("select id from resume_version where id=? and student_id=? for update",Long.class,id,owner);
        if (locked.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
        var v=versions.findByIdAndStudentId(id,owner).orElseThrow();
        if (!"REVIEW".equals(v.changeLog.path("step").asText())) throw new ResponseStatusException(CONFLICT);
        if (decision.acceptedChangeIds()==null || decision.projectConfirmations()==null)
            throw new ResponseStatusException(BAD_REQUEST);
        var file=files.findByStudentId(owner).orElseThrow(()->new ResponseStatusException(CONFLICT));
        var a=analyzer.analyze(owner,v.internshipId,v.keywords).analysis();
        if (!v.baseRevision.equals(file.revision) || !v.jdHash.equals(a.jdHash())) throw new ResponseStatusException(CONFLICT);
        var accepted=new ArrayList<Request>();
        var confirmed=new HashSet<Request>();
        for (var c:v.changeLog.path("changes")) {
            int change=c.get("changeId").asInt();
            if (!decision.acceptedChangeIds().contains(change)) continue;
            var terms=new ArrayList<String>();
            c.get("keywordsAdded").forEach(k -> terms.add(k.asText()));
            if (decision.selectedSkills()!=null) terms.retainAll(decision.selectedSkills());
            if (terms.isEmpty()) throw new ResponseStatusException(BAD_REQUEST);
            var req=new Request(c.get("paragraphId").asInt(),Section.valueOf(c.get("section").asText()),terms);
            if (req.section()==Section.PROJECT_DESCRIPTION || req.section()==Section.PROJECT_TECHNOLOGY) {
                if (!decision.projectConfirmations().contains(change)) throw new ResponseStatusException(BAD_REQUEST);
                confirmed.add(req);
            }
            accepted.add(req);
        }
        if (accepted.size()!=decision.acceptedChangeIds().size()) throw new ResponseStatusException(BAD_REQUEST);
        var extra=new LinkedHashSet<String>();
        if (decision.selectedSkills()!=null) {
            for (String term:decision.selectedSkills()) {
                var k=a.keywords().stream().filter(x->x.term().equals(term) && x.group()!=Group.PRESENT)
                    .findFirst().orElseThrow(()->new ResponseStatusException(BAD_REQUEST));
                if (k.group()==Group.UNSUPPORTED && (decision.selfDeclared()==null || !decision.selfDeclared().contains(term)))
                    throw new ResponseStatusException(BAD_REQUEST);
                extra.add(term);
            }
            accepted.forEach(req->extra.removeAll(req.terms()));
        }
        if (!extra.isEmpty()) {
            var last=a.spans().stream().filter(s->s.section()==Section.TECHNICAL_SKILLS)
                .reduce((x,y)->y).orElseThrow(()->new ResponseStatusException(UNPROCESSABLE_ENTITY));
            var terms=new ArrayList<String>();
            accepted.removeIf(req->{
                if (req.section()!=Section.TECHNICAL_SKILLS || req.paragraphId()!=last.paragraphId()) return false;
                terms.addAll(req.terms());
                return true;
            });
            terms.addAll(extra);
            accepted.add(new Request(last.paragraphId(),Section.TECHNICAL_SKILLS,terms,extra.size()));
        }
        var categories=new TreeMap<String,String>(String.CASE_INSENSITIVE_ORDER);
        skills.findAll().forEach(s->categories.put(s.getName(),s.getCategory()));
        LayoutCheckedEditor.Output output;
        try {
            output=editor.build(file.contents,a,accepted,confirmed,categories);
        } catch (IOException e) {
            throw new ResponseStatusException(SERVICE_UNAVAILABLE);
        }
        if (output.result().changes().size()!=accepted.size()) throw new ResponseStatusException(UNPROCESSABLE_ENTITY);
        var name=(profiles.resume(owner).name()+"_"+hiring.match(owner,v.internshipId).internship().title()+"_Resume")
            .replaceAll("[^\\p{L}\\p{N}_-]+","_");
        db.update("insert into tailored_document(version_id,filename,docx,pdf) values(?,?,?,?)",
            id,name,output.result().docx(),output.preview().pdf());
        ObjectNode log=(ObjectNode)v.changeLog;
        var manual=log.putArray("manualSkills");
        extra.forEach(manual::add);
        var declared=log.putArray("selfDeclared");
        a.keywords().stream().filter(k->k.group()==Group.UNSUPPORTED && extra.contains(k.term())).forEach(k->declared.add(k.term()));
        log.put("step","FINALIZED");
        var ids=log.putArray("acceptedChangeIds");
        decision.acceptedChangeIds().forEach(ids::add);
        var confirmations=log.putArray("projectConfirmations");
        decision.projectConfirmations().forEach(confirmations::add);
        var added=new HashSet<String>();
        accepted.forEach(r->added.addAll(r.terms()));
        if (!a.keywords().isEmpty()) {
            long covered=a.keywords().stream().filter(k->k.group()==Group.PRESENT || added.contains(k.term())).count();
            v.coverageAfter=BigDecimal.valueOf(Math.round(10000.0*covered/a.keywords().size()),2);
        }
        v.fileUrl="/api/v1/students/me/resume-tailor/"+id+"/download?format=docx";
        v.pdfUrl=v.fileUrl.replace("docx","pdf");
        versions.saveAndFlush(v);
    }

    public Document download(long owner,long version,String format) {
        if (!Set.of("docx","pdf").contains(format)) throw new ResponseStatusException(BAD_REQUEST);
        return db.query("""
            SELECT d.filename,CASE WHEN ?='pdf' THEN d.pdf ELSE d.docx END
            FROM tailored_document d JOIN resume_version v ON d.version_id=v.id
            WHERE v.student_id=? AND v.id=?
            """,(rs,n)->new Document(rs.getString(1)+"."+format,rs.getBytes(2)),format,owner,version)
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(NOT_FOUND));
    }
}
