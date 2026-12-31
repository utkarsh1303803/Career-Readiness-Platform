package com.acropolis.careerplatform.resumetailor.controller;

import com.acropolis.careerplatform.resumetailor.service.GenerationService;
import java.security.Principal;
import com.acropolis.careerplatform.resumetailor.service.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/students/me")
@PreAuthorize("hasRole('STUDENT')")
public class TailorController {
    private final GenerationService service;
    private final ReviewService reviews;
    public TailorController(GenerationService service,ReviewService reviews) { this.service=service; this.reviews=reviews; }

    @ExceptionHandler(org.springframework.web.server.ResponseStatusException.class)
    public org.springframework.http.ResponseEntity<java.util.Map<String,String>> error(
            org.springframework.web.server.ResponseStatusException e) {
        String message=e.getStatusCode().value()==422 ? "Upload a readable Word (.docx) resume first." :
            org.springframework.http.HttpStatus.valueOf(e.getStatusCode().value()).getReasonPhrase();
        return org.springframework.http.ResponseEntity.status(e.getStatusCode()).body(java.util.Map.of("message",message));
    }

    @PostMapping("/internships/{internshipId}/resume-tailor")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public GenerationService.Ticket start(Principal principal,@PathVariable long internshipId) {
        return service.start(Long.parseLong(principal.getName()),internshipId);
    }

    @GetMapping("/resume-tailor/{versionId}")
    public GenerationService.Review status(Principal principal,@PathVariable long versionId) {
        return service.review(Long.parseLong(principal.getName()),versionId);
    }

    @GetMapping("/internships/{internshipId}/resume-version")
    public GenerationService.Review latest(Principal principal,@PathVariable long internshipId) {
        return service.latest(Long.parseLong(principal.getName()),internshipId);
    }
    @GetMapping("/resume-versions")
    public java.util.List<ReviewService.Card> cards(Principal user) {
        return reviews.cards(Long.parseLong(user.getName()));
    }

    @PostMapping("/resume-tailor/{versionId}/apply")
    public GenerationService.Review approve(Principal user,@PathVariable long versionId,@RequestBody ReviewService.Decision decision) {
        long owner=Long.parseLong(user.getName());
        reviews.approve(owner,versionId,decision);
        return service.review(owner,versionId);
    }

    @GetMapping("/resume-tailor/{versionId}/download")
    public org.springframework.http.ResponseEntity<byte[]> download(Principal user,@PathVariable long versionId,
            @RequestParam String format) {
        var doc=reviews.download(Long.parseLong(user.getName()),versionId,format);
        var disposition=org.springframework.http.ContentDisposition.attachment()
            .filename(doc.name(),java.nio.charset.StandardCharsets.UTF_8).build();
        return org.springframework.http.ResponseEntity.ok().header("Content-Disposition",disposition.toString())
            .header("Cache-Control","private, no-store")
            .header("Content-Type",format.equals("pdf")?"application/pdf":
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
            .body(doc.bytes());
    }
}
