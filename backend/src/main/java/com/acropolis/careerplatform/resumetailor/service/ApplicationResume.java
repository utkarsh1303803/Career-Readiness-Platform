package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.internship.dto.HiringDtos.JobResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.CONFLICT;
import java.util.UUID;

@Service
public class ApplicationResume {
    private final JdbcTemplate db;

    public ApplicationResume(JdbcTemplate db) { this.db=db; }

    public String attach(long owner,long job,JobResponse posting,long version,long application) {
        String hash=KeywordClassifier.hash(ResumeAnalysisService.details(posting));
        // Copy exactly the reviewed DOCX. Recruiter reads only the application copy.
        return db.query("""
            INSERT INTO resume_file(application_id,revision,filename,contents)
            SELECT ?,?,left(d.filename,145) || '_v' || v.version_number || '.docx',d.docx
            FROM resume_version v JOIN tailored_document d ON d.version_id=v.id
            JOIN resume_file f ON f.id=v.base_resume_id AND f.student_id=v.student_id AND f.revision=v.base_revision
            WHERE v.id=? AND v.student_id=? AND v.internship_id=? AND v.status='READY'
              AND v.change_log->>'step'='FINALIZED' AND v.jd_hash=? AND octet_length(d.docx)<=5242880
            RETURNING filename
            """,(rs,row)->rs.getString(1),application,UUID.randomUUID(),version,owner,job,hash)
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(CONFLICT));
    }
}
