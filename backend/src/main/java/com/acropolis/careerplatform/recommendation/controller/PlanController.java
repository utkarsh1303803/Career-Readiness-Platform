package com.acropolis.careerplatform.recommendation.controller;

import com.acropolis.careerplatform.recommendation.dto.PlanDtos.*;
import com.acropolis.careerplatform.recommendation.service.RecommendationService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@PreAuthorize("hasRole('STUDENT')")
public class PlanController {
    private final RecommendationService recommendations;
    public PlanController(RecommendationService recommendations) { this.recommendations = recommendations; }

    @GetMapping("/students/me/recommendations")
    public List<TaskResponse> plan(Principal user,@RequestParam long roleId) {
        return recommendations.plan(Long.parseLong(user.getName()),roleId);
    }

    @PatchMapping("/recommendations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void update(Principal user,@PathVariable long id,@Valid @RequestBody ProgressRequest input) {
        recommendations.update(Long.parseLong(user.getName()),id,input);
    }
}
