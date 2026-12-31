package com.acropolis.careerplatform.analytics.service;

import com.acropolis.careerplatform.analytics.dto.CollegeDtos.*;
import java.util.List;
import com.acropolis.careerplatform.analytics.entity.*;
import com.acropolis.careerplatform.analytics.repository.*;
import com.acropolis.careerplatform.auth.entity.Role;
import com.acropolis.careerplatform.auth.service.AuthService;
import com.acropolis.careerplatform.skill.service.SkillService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional(readOnly=true)
public class CollegeServiceImpl implements CollegeService {
    private final DepartmentRepository departments;
    private final RosterRepository members;
    private final TrainingProgramRepository programs;
    private final TrainingEnrollmentRepository enrollments;
    private final AuthService users;
    private final SkillService skills;

    public CollegeServiceImpl(DepartmentRepository departments,RosterRepository members,
            TrainingProgramRepository programs,TrainingEnrollmentRepository enrollments,
            AuthService users,SkillService skills) {
        this.departments=departments;
        this.members=members;
        this.programs=programs;
        this.enrollments=enrollments;
        this.users=users;
        this.skills=skills;
    }

    private ResponseStatusException missing() { return new ResponseStatusException(NOT_FOUND); }
    private DepartmentResponse dto(Department d) {
        return new DepartmentResponse(d.getId(),d.collegeId,d.name,d.programme);
    }

    public List<DepartmentResponse> departments(Long owner) {
        return (owner==null ? departments.findAll() : departments.findByCollegeIdOrderByName(owner))
            .stream().map(this::dto).toList();
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest input) {
        if (users.me(input.collegeId()).role()!=Role.COLLEGE) throw new ResponseStatusException(BAD_REQUEST);
        var d=new Department();
        d.collegeId=input.collegeId();
        d.name=input.name().strip();
        d.programme=input.programme().strip();
        return dto(departments.save(d));
    }

    public List<MemberResponse> roster() {
        return members.findAll().stream().map(m -> new MemberResponse(m.getId(),m.departmentId,m.studentId)).toList();
    }

    @Transactional
    public MemberResponse assign(MemberRequest input) {
        if (!departments.existsById(input.departmentId()) || users.me(input.studentId()).role()!=Role.STUDENT)
            throw new ResponseStatusException(BAD_REQUEST);
        var m=new Roster();
        m.departmentId=input.departmentId();
        m.studentId=input.studentId();
        members.save(m);
        return new MemberResponse(m.getId(),m.departmentId,m.studentId);
    }

    @Transactional
    public void revoke(long id) { members.deleteById(id); }

    public List<StudentResponse> students(long owner) {
        return departments.students(owner).stream()
            .map(s -> new StudentResponse(s.getDepartmentId(),s.getStudentId(),s.getStudent())).toList();
    }

    private void scope(long owner,long departmentId) {
        departments.findByIdAndCollegeId(departmentId,owner).orElseThrow(this::missing);
    }

    public List<GapResponse> gaps(long owner,long roleId,Long departmentId) {
        if (departmentId!=null) scope(owner,departmentId);
        return departments.gaps(owner,roleId).stream()
            .filter(g -> departmentId==null || departmentId.equals(g.getDepartmentId()))
            .map(g -> new GapResponse(g.getDepartmentId(),g.getSkill(),g.getStudents(),
                g.getAssessed(),g.getBelowTarget(),g.getMet())).toList();
    }

    public List<ReadinessResponse> readiness(long owner,long roleId) {
        var rows=gaps(owner,roleId,null);
        var roster=students(owner);
        return departments(owner).stream().map(d -> {
            var group=rows.stream().filter(g -> g.departmentId().equals(d.id())).toList();
            return new ReadinessResponse(d.id(),roster.stream().filter(s -> s.departmentId().equals(d.id())).count(),
                group.stream().mapToLong(GapResponse::students).sum(),
                group.stream().mapToLong(GapResponse::assessed).sum(),
                group.stream().mapToLong(GapResponse::met).sum());
        }).toList();
    }

    public List<OutcomeResponse> outcomes(long owner) {
        return departments.outcomes(owner).stream()
            .map(o -> new OutcomeResponse(o.getDepartmentId(),o.getStatus(),o.getApplications())).toList();
    }

    private TrainingProgram program(long owner,long id) {
        var p=programs.findById(id).orElseThrow(this::missing);
        scope(owner,p.departmentId);
        return p;
    }

    private ProgramResponse dto(TrainingProgram p) {
        return new ProgramResponse(p.getId(),p.departmentId,p.skillId,p.title,p.starts,p.ends,
            enrollments.findByProgramId(p.getId()).stream().map(e -> new EnrollmentRequest(e.studentId,e.status)).toList());
    }

    public List<ProgramResponse> programs(long owner) {
        var ids=departments(owner).stream().map(DepartmentResponse::id).toList();
        return programs.findByDepartmentIdInOrderByIdDesc(ids).stream().map(this::dto).toList();
    }

    @Transactional
    public ProgramResponse save(long owner,Long id,TrainingRequest input) {
        scope(owner,input.departmentId());
        var p=id==null ? new TrainingProgram() : program(owner,id);
        if (input.ends().isBefore(input.starts()) || !skills.exists(input.skillId())
                || (id!=null && !p.departmentId.equals(input.departmentId())))
            throw new ResponseStatusException(BAD_REQUEST);
        p.departmentId=input.departmentId();
        p.skillId=input.skillId();
        p.title=input.title().strip();
        p.starts=input.starts();
        p.ends=input.ends();
        return dto(programs.save(p));
    }

    @Transactional
    public void remove(long owner,long id) { programs.delete(program(owner,id)); }

    @Transactional
    public void enroll(long owner,long id,EnrollmentRequest input) {
        var p=program(owner,id);
        if (students(owner).stream().noneMatch(s -> s.departmentId().equals(p.departmentId)
                && s.studentId().equals(input.studentId()))) throw missing();
        var e=enrollments.findByProgramIdAndStudentId(id,input.studentId()).orElseGet(TrainingEnrollment::new);
        e.status=input.status();
        e.programId=id;
        e.departmentId=p.departmentId;
        e.studentId=input.studentId();
        enrollments.save(e);
    }

    private String cell(String value) {
        String text=value.replaceAll("[\\p{Cntrl}]"," ").strip();
        if (text.matches("^[=+@-].*")) text="'"+text;
        return "\"" + text.replace("\"","\"\"") + "\"";
    }

    public String csv(long owner,String type,long roleId) {
        var names=new java.util.HashMap<Long,String>();
        departments(owner).forEach(d -> names.put(d.id(),cell(d.name()+" / "+d.programme())));
        var out=new StringBuilder("Department,");
        switch(type) {
            case "readiness" -> {
                out.append("Students,Targets,Assessed,Met\r\n");
                readiness(owner,roleId).forEach(r -> out.append(names.get(r.departmentId())+","+r.students()+","+r.targets()+","+r.assessed()+","+r.met()+"\r\n"));
            }
            case "skill-gaps" -> {
                out.append("Skill,Students,Assessed,Below target,Met\r\n");
                gaps(owner,roleId,null).forEach(g -> out.append(names.get(g.departmentId())+","+cell(g.skill())+","+g.students()+","+g.assessed()+","+g.belowTarget()+","+g.met()+"\r\n"));
            }
            case "internships" -> {
                out.append("Status,Applications\r\n");
                outcomes(owner).forEach(o -> out.append(names.get(o.departmentId())+","+o.status()+","+o.applications()+"\r\n"));
            }
            case "training" -> {
                out.append("Program,Participating,Completed\r\n");
                programs(owner).forEach(p -> out.append(names.get(p.departmentId())+","+cell(p.title())+","+
                    p.enrollments().stream().filter(e -> !e.status().equals("DROPPED")).count()+","+
                    p.enrollments().stream().filter(e -> e.status().equals("COMPLETED")).count()+"\r\n"));
            }
            default -> throw new ResponseStatusException(BAD_REQUEST);
        }
        return out.toString();
    }
}
