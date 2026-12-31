package com.acropolis.careerplatform.assessment.controller;

import com.acropolis.careerplatform.assessment.dto.QuizDtos.*;
import java.util.List;
import com.acropolis.careerplatform.assessment.service.QuizService;
import jakarta.validation.Valid;
import java.security.Principal;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.http.HttpStatus;

@RestController
@EnableScheduling
@RequestMapping("/api/v1")
@PreAuthorize("hasRole('STUDENT')")
public class QuizController {
    private final QuizService service;
    public QuizController(QuizService service) { this.service = service; }

    private long owner(Principal user) { return Long.parseLong(user.getName()); }

    @GetMapping("/assessments")
    public List<QuizResponse> catalog(@RequestParam(required=false) Long skillId) {
        return service.catalog(skillId);
    }

    @GetMapping("/students/me/attempts")
    public List<AttemptResponse> history(Principal user) { return service.history(owner(user)); }

    @PostMapping("/assessments/{id}/attempts")
    public PlayerResponse start(Principal user,@PathVariable long id) { return service.start(owner(user),id); }

    @GetMapping("/attempts/{id}")
    public PlayerResponse resume(Principal user,@PathVariable long id) { return service.resume(owner(user),id); }

    @PutMapping("/attempts/{id}/answers")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void answer(Principal user,@PathVariable long id,@Valid @RequestBody AnswerRequest input) {
        service.answer(owner(user),id,input);
    }

    @PutMapping("/attempts/{id}/submit")
    public AttemptResponse submit(Principal user,@PathVariable long id) { return service.submit(owner(user),id); }

    @GetMapping("/admin/assessments")
    @PreAuthorize("hasRole('ADMIN')")
    public List<AdminResponse> manage() { return service.manage(); }

    @PostMapping("/admin/assessments")
    @PreAuthorize("hasRole('ADMIN')")
    public AdminResponse create(@Valid @RequestBody QuizRequest input) { return service.publish(null,input); }

    @PutMapping("/admin/assessments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public AdminResponse update(@PathVariable long id,@Valid @RequestBody QuizRequest input) {
        return service.publish(id,input);
    }

    @DeleteMapping("/admin/assessments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archive(@PathVariable long id) { service.archive(id); }
}
