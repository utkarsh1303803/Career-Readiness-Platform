package com.acropolis.careerplatform.auth.controller;

import com.acropolis.careerplatform.auth.dto.UserAdminDtos.*;
import java.util.*;
import com.acropolis.careerplatform.auth.service.UserAdminService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserAdminController {
    private final UserAdminService service;
    public UserAdminController(UserAdminService service) { this.service=service; }

    @GetMapping
    public List<UserResponse> list() { return service.list(); }

    @PostMapping
    public UserResponse add(Principal p,@Valid @RequestBody UserRequest input) {
        return service.save(Long.parseLong(p.getName()),null,input);
    }

    @PutMapping("/{id}")
    public UserResponse edit(Principal p,@PathVariable long id,@Valid @RequestBody UserRequest input) {
        return service.save(Long.parseLong(p.getName()),id,input);
    }

    @DeleteMapping("/{id}")
    public void remove(Principal p,@PathVariable long id) { service.delete(Long.parseLong(p.getName()),id); }
}
