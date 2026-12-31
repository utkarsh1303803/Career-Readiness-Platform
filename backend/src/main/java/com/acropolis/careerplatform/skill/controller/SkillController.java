package com.acropolis.careerplatform.skill.controller;

import com.acropolis.careerplatform.common.dto.PageResponse;
import com.acropolis.careerplatform.skill.dto.SkillResponse;
import com.acropolis.careerplatform.skill.service.SkillService;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/v1/skills")
public class SkillController {
    private final SkillService service;

    public SkillController(SkillService service) {
        this.service = service;
    }

    @GetMapping
    @org.springframework.security.access.prepost.PreAuthorize("isAuthenticated()")
    public PageResponse<SkillResponse> list(@RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue="") String q,@RequestParam(defaultValue="") String category) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid pagination");
        }
        return service.list(page, size,q,category);
    }
}


