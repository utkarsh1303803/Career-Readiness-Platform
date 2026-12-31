package com.acropolis.careerplatform.profile.controller;

import com.acropolis.careerplatform.profile.service.ProfileImport;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/students/me/resume/import")
@PreAuthorize("hasRole('STUDENT')")
public class ImportController {
    private final ProfileImport service;

    public ImportController(ProfileImport service) { this.service=service; }

    @PostMapping("/preview")
    public ProfileImport.Preview preview(Principal user,@RequestParam UUID revision,
            @RequestParam(defaultValue="false") boolean ai) {
        return service.preview(Long.parseLong(user.getName()),revision,ai);
    }

    @PostMapping
    public int save(Principal user,@Valid @RequestBody ProfileImport.Selection data) {
        return service.save(Long.parseLong(user.getName()),data);
    }
}
