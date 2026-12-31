package com.acropolis.careerplatform.internship.controller;

import java.security.Principal;
import java.time.*;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
public class DashboardController {
    private final JdbcTemplate db;

    public DashboardController(JdbcTemplate db) {
        this.db = db;
    }

    public record Posting(long id,String title,String status,LocalDate deadline,
                          int pending,int shortlisted,int rejected,int withdrawn) {}
    public record Recent(long id,long postingId,String title,String name,String status,Instant appliedOn) {}
    public record Summary(String company,LocalDate today,List<Posting> postings,List<Recent> recent) {}

    @GetMapping("/api/v1/company/dashboard")
    @PreAuthorize("hasRole('RECRUITER')")
    @Transactional(readOnly=true,isolation=Isolation.REPEATABLE_READ)
    public Summary dashboard(Principal user) {
        long owner = Long.parseLong(user.getName());
        var company = db.queryForList("SELECT name FROM company WHERE recruiter_id=?",String.class,owner);
        var today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        if (company.isEmpty()) return new Summary(null,today,List.of(),List.of());
        var postings = db.query("""
            SELECT i.id,i.title,i.status,i.deadline,
                   count(*) FILTER (WHERE a.status='APPLIED') AS pending,
                   count(*) FILTER (WHERE a.status='SHORTLISTED') AS shortlisted,
                   count(*) FILTER (WHERE a.status='REJECTED') AS rejected,
                   count(*) FILTER (WHERE a.status='WITHDRAWN') AS withdrawn
            FROM company c JOIN internship i ON i.company_id=c.id
            LEFT JOIN application a ON a.internship_id=i.id
            WHERE c.recruiter_id=? GROUP BY i.id ORDER BY i.deadline,i.id DESC
            """,(rs,n) -> new Posting(rs.getLong("id"),rs.getString("title"),rs.getString("status"),
                rs.getObject("deadline",LocalDate.class),rs.getInt("pending"),rs.getInt("shortlisted"),
                rs.getInt("rejected"),rs.getInt("withdrawn")),owner);
        var recent = db.query("""
            SELECT a.id,i.id AS posting_id,i.title,a.student_name,a.status,a.applied_on
            FROM company c JOIN internship i ON i.company_id=c.id JOIN application a ON a.internship_id=i.id
            WHERE c.recruiter_id=? AND a.status<>'WITHDRAWN'
            ORDER BY a.applied_on DESC,a.id DESC LIMIT 5
            """,(rs,n) -> new Recent(rs.getLong("id"),rs.getLong("posting_id"),rs.getString("title"),
                rs.getString("student_name"),rs.getString("status"),rs.getTimestamp("applied_on").toInstant()),owner);
        return new Summary(company.get(0),today,postings,recent);
    }
}
