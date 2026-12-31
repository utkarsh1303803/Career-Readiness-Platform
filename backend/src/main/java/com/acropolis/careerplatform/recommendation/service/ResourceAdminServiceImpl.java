package com.acropolis.careerplatform.recommendation.service;

import com.acropolis.careerplatform.recommendation.dto.ResourceAdminDtos.*;
import java.util.*;
import com.acropolis.careerplatform.recommendation.entity.*;
import com.acropolis.careerplatform.recommendation.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class ResourceAdminServiceImpl implements ResourceAdminService {
    private final LearningResourceRepository repo;

    public ResourceAdminServiceImpl(LearningResourceRepository repo) {
        this.repo=repo;
    }

    private LearningResource row(long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    private ResourceResponse dto(LearningResource r) {
        return new ResourceResponse(r.getId(),r.skillId,r.level,r.title,r.instructions,r.durationMinutes);
    }

    @Transactional(readOnly=true)
    public List<ResourceResponse> list() {
        return repo.findAll(org.springframework.data.domain.Sort.by("id")).stream().map(this::dto).toList();
    }

    public ResourceResponse save(long owner,Long id,ResourceRequest v) {
        var r = id==null ? new LearningResource() : row(id);
        r.skillId=v.skillId();
        r.level=v.level();
        r.title=v.title().strip();
        r.instructions=v.instructions();
        r.durationMinutes=v.durationMinutes();
        return dto(repo.saveAndFlush(r));
    }

    public void delete(long owner,long id) {
        repo.delete(row(id));
    }
}
