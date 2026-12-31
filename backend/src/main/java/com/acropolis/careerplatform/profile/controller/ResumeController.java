package com.acropolis.careerplatform.profile.controller;

import com.acropolis.careerplatform.profile.service.ResumeService;
import com.acropolis.careerplatform.internship.service.HiringService;
import java.security.Principal;
import java.util.UUID;
import java.nio.charset.StandardCharsets;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.http.*;

@RestController
@RequestMapping("/api/v1")
@PreAuthorize("hasRole('STUDENT')")
public class ResumeController {
    private final ResumeService files;
    private final HiringService hiring;

    public ResumeController(ResumeService files,HiringService hiring) {
        this.files=files;
        this.hiring=hiring;
    }

    private long owner(Principal user) { return Long.parseLong(user.getName()); }

    @GetMapping("/students/me/resume")
    public ResumeService.Info current(Principal user) { return files.current(owner(user)); }

    @PostMapping(value="/students/me/resume",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResumeService.Info upload(Principal user,@RequestParam("file") MultipartFile file) {
        return files.upload(owner(user),file);
    }

    @DeleteMapping("/students/me/resume")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(Principal user,@RequestParam UUID revision) { files.remove(owner(user),revision); }

    private ResponseEntity<byte[]> send(ResumeService.Download file) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .contentType(MediaType.APPLICATION_OCTET_STREAM)
            .header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment()
                .filename(file.filename(),StandardCharsets.UTF_8).build().toString())
            .body(file.data());
    }

    @GetMapping("/students/me/resume/download")
    public ResponseEntity<byte[]> download(Principal user) { return send(files.download(owner(user))); }

    @GetMapping("/company/applications/{id}/resume")
    @PreAuthorize("hasRole('RECRUITER')")
    public ResponseEntity<byte[]> submitted(Principal user,@PathVariable long id) {
        return send(hiring.submittedResume(owner(user),id));
    }
}
