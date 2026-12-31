package com.acropolis.careerplatform.skill.service;

import com.acropolis.careerplatform.skill.dto.RoleAdminDtos.*;
import java.util.*;
import com.acropolis.careerplatform.skill.entity.*;
import com.acropolis.careerplatform.skill.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class RoleAdminServiceImpl implements RoleAdminService {
    private final RoleProfileRepository repo;
    private final RoleSkillRepository needs;

    public RoleAdminServiceImpl(RoleProfileRepository repo, RoleSkillRepository needs) {
        this.repo=repo;
        this.needs=needs;
    }

    private RoleProfile row(long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    private RoleResponse dto(RoleProfile r) {
        return new RoleResponse(r.getId(),r.name,needs.requirements(r.getId()).stream().map(x -> new com.acropolis.careerplatform.skill.dto.RoleAdminDtos.Need(x.skillId(),x.requiredLevel(),x.requirementType())).toList());
    }

    @Transactional(readOnly=true)
    public List<RoleResponse> list() {
        return repo.findAll(org.springframework.data.domain.Sort.by("id")).stream().map(this::dto).toList();
    }

    public RoleResponse save(long owner,Long id,RoleRequest v) {
        var r = id==null ? new RoleProfile() : row(id);
        r.name=v.name().strip();
        repo.saveAndFlush(r);
        needs.deleteByRoleId(r.getId());
        needs.flush();
        for (var item : v.requirements()) {
            var link = new RoleSkill();
            link.roleId=r.getId();
            link.skillId=item.skillId();
            link.requirementType=item.requirementType();
            link.minLevel=item.minLevel();
            needs.save(link);
        }
        needs.flush();
        return dto(repo.saveAndFlush(r));
    }

    public void delete(long owner,long id) {
        row(id);
        needs.deleteByRoleId(id);
        needs.flush();
        repo.deleteById(id);
    }
}
