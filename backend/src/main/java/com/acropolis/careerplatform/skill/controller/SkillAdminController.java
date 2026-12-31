package com.acropolis.careerplatform.skill.controller;

import com.acropolis.careerplatform.skill.dto.SkillAdminDtos.*;
import java.util.*;
import com.acropolis.careerplatform.skill.service.SkillAdminService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/skills")
@PreAuthorize("hasRole('ADMIN')")
public class SkillAdminController {
    private final SkillAdminService service;
    public SkillAdminController(SkillAdminService service) { this.service=service; }

    @GetMapping
    public List<SkillResponse> list() { return service.list(); }

    @PostMapping
    public SkillResponse add(Principal p,@Valid @RequestBody SkillRequest input) {
        return service.save(Long.parseLong(p.getName()),null,input);
    }

    @PutMapping("/{id}")
    public SkillResponse edit(Principal p,@PathVariable long id,@Valid @RequestBody SkillRequest input) {
        return service.save(Long.parseLong(p.getName()),id,input);
    }

    @DeleteMapping("/{id}")
    public void remove(Principal p,@PathVariable long id) { service.delete(Long.parseLong(p.getName()),id); }
}
