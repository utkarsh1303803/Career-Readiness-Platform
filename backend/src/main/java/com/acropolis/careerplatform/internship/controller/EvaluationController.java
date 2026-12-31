package com.acropolis.careerplatform.internship.controller;

import com.acropolis.careerplatform.internship.dto.HiringDtos.Evaluation;
import com.acropolis.careerplatform.internship.service.ProjectEvaluation;
import java.security.Principal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class EvaluationController {
    private final ProjectEvaluation service;
    public EvaluationController(ProjectEvaluation service) {this.service=service;}

    @PostMapping("/api/v1/company/applications/{id}/evaluate")
    @PreAuthorize("hasRole('RECRUITER')")
    public Evaluation evaluate(Principal user,@PathVariable long id) {
        return service.evaluate(Long.parseLong(user.getName()),id);
    }
}
