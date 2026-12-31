package com.acropolis.careerplatform.gap.service;

import com.acropolis.careerplatform.gap.dto.GapReportResponse;

public interface GapAnalysisService {
    GapReportResponse internship(long owner,long internshipId);
    GapReportResponse report(long owner,long roleId);
}

