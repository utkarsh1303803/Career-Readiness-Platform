package com.acropolis.careerplatform.analytics.controller;

import com.acropolis.careerplatform.analytics.dto.CollegeDtos.*;
import com.acropolis.careerplatform.analytics.service.CollegeService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.List;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
@PreAuthorize("hasRole('COLLEGE')")
public class CollegeController {
    private final CollegeService college;
    public CollegeController(CollegeService college) { this.college=college; }
    private long id(Principal p) { return Long.parseLong(p.getName()); }

    @GetMapping("/admin/departments")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DepartmentResponse> departments() { return college.departments(null); }

    @PostMapping("/admin/departments")
    @PreAuthorize("hasRole('ADMIN')")
    public DepartmentResponse create(@Valid @RequestBody DepartmentRequest input) { return college.create(input); }

    @GetMapping("/admin/roster")
    @PreAuthorize("hasRole('ADMIN')")
    public List<MemberResponse> roster() { return college.roster(); }

    @PostMapping("/admin/roster")
    @PreAuthorize("hasRole('ADMIN')")
    public MemberResponse assign(@Valid @RequestBody MemberRequest input) { return college.assign(input); }

    @DeleteMapping("/admin/roster/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void revoke(@PathVariable long id) { college.revoke(id); }

    @GetMapping("/college/departments")
    public List<DepartmentResponse> departments(Principal p) { return college.departments(id(p)); }

    @GetMapping("/college/students")
    public List<StudentResponse> students(Principal p) { return college.students(id(p)); }

    @GetMapping("/college/students/{id}")
    public StudentResponse student(Principal p,@PathVariable long id) {
        return college.students(id(p)).stream().filter(s -> s.studentId()==id).findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @GetMapping("/college/analytics/skill-gaps")
    public List<GapResponse> gaps(Principal p,@RequestParam long roleId,@RequestParam(required=false) Long departmentId) {
        return college.gaps(id(p),roleId,departmentId);
    }

    @GetMapping("/college/analytics/readiness")
    public List<ReadinessResponse> readiness(Principal p,@RequestParam long roleId) {
        return college.readiness(id(p),roleId);
    }

    @GetMapping("/college/analytics/internships")
    public List<OutcomeResponse> outcomes(Principal p) { return college.outcomes(id(p)); }

    @GetMapping("/college/training-programs")
    public List<ProgramResponse> programs(Principal p) { return college.programs(id(p)); }

    @PostMapping("/college/training-programs")
    public ProgramResponse create(Principal p,@Valid @RequestBody TrainingRequest input) {
        return college.save(id(p),null,input);
    }

    @PutMapping("/college/training-programs/{id}")
    public ProgramResponse edit(Principal p,@PathVariable long id,@Valid @RequestBody TrainingRequest input) {
        return college.save(id(p),id,input);
    }

    @DeleteMapping("/college/training-programs/{id}")
    public void remove(Principal p,@PathVariable long id) { college.remove(id(p),id); }

    @PostMapping("/college/training-programs/{id}/enroll")
    public void enroll(Principal p,@PathVariable long id,@Valid @RequestBody EnrollmentRequest input) {
        college.enroll(id(p),id,input);
    }

    @GetMapping(value="/college/reports/export",produces="text/csv;charset=UTF-8")
    public ResponseEntity<String> csv(Principal p,@RequestParam String type,@RequestParam(defaultValue="1") long roleId) {
        return ResponseEntity.ok().header("Content-Disposition","attachment; filename=college.csv")
            .body(college.csv(id(p),type,roleId));
    }
}
