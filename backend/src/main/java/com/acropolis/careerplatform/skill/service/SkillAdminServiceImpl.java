package com.acropolis.careerplatform.skill.service;

import com.acropolis.careerplatform.skill.dto.SkillAdminDtos.*;
import java.util.*;
import com.acropolis.careerplatform.skill.entity.*;
import com.acropolis.careerplatform.skill.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class SkillAdminServiceImpl implements SkillAdminService {
    private final SkillRepository repo;

    public SkillAdminServiceImpl(SkillRepository repo) {
        this.repo=repo;
    }

    private Skill row(long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    private SkillResponse dto(Skill r) {
        return new SkillResponse(r.getId(),r.getName(),r.getCategory(),r.getTaxonomyCode());
    }

    @Transactional(readOnly=true)
    public List<SkillResponse> list() {
        return repo.findAll(org.springframework.data.domain.Sort.by("id")).stream().map(this::dto).toList();
    }

    public SkillResponse save(long owner,Long id,SkillRequest v) {
        var r = id==null ? new Skill() : row(id);
        r.update(v.name().strip(),v.category().strip(),v.taxonomyCode());
        return dto(repo.saveAndFlush(r));
    }

    public void delete(long owner,long id) {
        repo.delete(row(id));
    }
}
