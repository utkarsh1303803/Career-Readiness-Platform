package com.acropolis.careerplatform.skill.controller;

import com.acropolis.careerplatform.skill.dto.RoleAdminDtos.*;
import java.util.*;
import com.acropolis.careerplatform.skill.service.RoleAdminService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/roles")
@PreAuthorize("hasRole('ADMIN')")
public class RoleAdminController {
    private final RoleAdminService service;
    public RoleAdminController(RoleAdminService service) { this.service=service; }

    @GetMapping
    public List<RoleResponse> list() { return service.list(); }

    @PostMapping
    public RoleResponse add(Principal p,@Valid @RequestBody RoleRequest input) {
        return service.save(Long.parseLong(p.getName()),null,input);
    }

    @PutMapping("/{id}")
    public RoleResponse edit(Principal p,@PathVariable long id,@Valid @RequestBody RoleRequest input) {
        return service.save(Long.parseLong(p.getName()),id,input);
    }

    @DeleteMapping("/{id}")
    public void remove(Principal p,@PathVariable long id) { service.delete(Long.parseLong(p.getName()),id); }
}
