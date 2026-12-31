package com.acropolis.careerplatform.internship.service;

import com.acropolis.careerplatform.internship.dto.HiringDtos.Terms;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.ProfileResponse;
import java.math.BigDecimal;
import java.util.*;

final class Eligibility {
    private Eligibility() {}

    static List<String> issues(Terms t, ProfileResponse p) {
        if (t == null) return List.of();
        var issues = new ArrayList<String>();
        minimum(issues,"CGPA",p.cgpa(),t.minCgpa());
        minimum(issues,"Class 10 percentage",p.tenthPercent(),t.minTenth());
        minimum(issues,"Class 12 percentage",p.twelfthPercent(),t.minTwelfth());
        if (t.maxBacklogs()!=null) {
            if (p.backlogs()==null) issues.add("Add your active backlog count.");
            else if (p.backlogs()>t.maxBacklogs()) issues.add("Active backlogs exceed the limit of "+t.maxBacklogs()+".");
        }
        if (t.graduationYear()!=null && !t.graduationYear().equals(p.graduationYear()))
            issues.add(p.graduationYear()==null ? "Add your graduation year." : "Graduation year must be "+t.graduationYear()+".");
        if (t.branches()!=null && !t.branches().isBlank()) {
            if (p.department()==null || p.department().isBlank()) issues.add("Add your department or branch.");
            else if (Arrays.stream(t.branches().split(",")).noneMatch(s -> s.strip().equalsIgnoreCase(p.department().strip())))
                issues.add("Your branch is outside the listed branches.");
        }
        return issues;
    }

    private static void minimum(List<String> issues,String label,BigDecimal value,BigDecimal limit) {
        if (limit==null) return;
        if (value==null) issues.add("Add your "+label+".");
        else if (value.compareTo(limit)<0) issues.add(label+" is below "+limit+".");
    }
}
