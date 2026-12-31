package com.acropolis.careerplatform.recommendation.controller;

import com.acropolis.careerplatform.recommendation.dto.ResourceAdminDtos.*;
import java.util.*;
import com.acropolis.careerplatform.recommendation.service.ResourceAdminService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/resources")
@PreAuthorize("hasRole('ADMIN')")
public class ResourceAdminController {
    private final ResourceAdminService service;
    public ResourceAdminController(ResourceAdminService service) { this.service=service; }

    @GetMapping
    public List<ResourceResponse> list() { return service.list(); }

    @PostMapping
    public ResourceResponse add(Principal p,@Valid @RequestBody ResourceRequest input) {
        return service.save(Long.parseLong(p.getName()),null,input);
    }

    @PutMapping("/{id}")
    public ResourceResponse edit(Principal p,@PathVariable long id,@Valid @RequestBody ResourceRequest input) {
        return service.save(Long.parseLong(p.getName()),id,input);
    }

    @DeleteMapping("/{id}")
    public void remove(Principal p,@PathVariable long id) { service.delete(Long.parseLong(p.getName()),id); }
}
