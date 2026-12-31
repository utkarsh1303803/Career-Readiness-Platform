package com.acropolis.careerplatform.gap.controller;

import com.acropolis.careerplatform.gap.dto.GapReportResponse;
import com.acropolis.careerplatform.gap.service.GapAnalysisService;
import java.security.Principal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class GapController {
    private final GapAnalysisService gaps;
    public GapController(GapAnalysisService gaps) { this.gaps = gaps; }

    @GetMapping("/api/v1/students/me/gap-report")
    @PreAuthorize("hasRole('STUDENT')")
    public GapReportResponse report(Principal user,@RequestParam(required=false) Long roleId,
            @RequestParam(required=false) Long internshipId) {
        if ((roleId==null)==(internshipId==null)) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST);
        if (internshipId!=null) return gaps.internship(Long.parseLong(user.getName()),internshipId);
        return gaps.report(Long.parseLong(user.getName()),roleId);
    }
}

