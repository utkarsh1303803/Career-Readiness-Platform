package com.acropolis.careerplatform.skill.controller;

import com.acropolis.careerplatform.skill.dto.TargetDtos.RoleResponse;
import com.acropolis.careerplatform.skill.service.TargetService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
public class TargetController {
    private final TargetService targets;
    public TargetController(TargetService targets) { this.targets = targets; }

    @GetMapping("/api/v1/roles")
    @PreAuthorize("isAuthenticated()")
    public List<RoleResponse> roles(@RequestParam(defaultValue="") String q) {
        return targets.roles().stream().filter(r -> r.name().toLowerCase(java.util.Locale.ROOT)
            .contains(q.strip().toLowerCase(java.util.Locale.ROOT))).toList();
    }
}

