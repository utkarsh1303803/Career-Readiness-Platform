package com.acropolis.careerplatform.skill.service;

import com.acropolis.careerplatform.common.dto.PageResponse;
import com.acropolis.careerplatform.skill.dto.SkillResponse;
import com.acropolis.careerplatform.skill.repository.SkillRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SkillServiceImpl implements SkillService {
    private final SkillRepository repository;

    public SkillServiceImpl(SkillRepository repository) {
        this.repository = repository;
    }

    public java.util.Map<Long,String> names(java.util.List<Long> ids) {
        return repository.findAllById(ids).stream().collect(java.util.stream.Collectors.toMap(
            s -> s.getId(), s -> s.getName()));
    }

    public boolean exists(long id) { return repository.existsById(id); }

    @Transactional(readOnly = true)
    public PageResponse<SkillResponse> list(int page, int size,String q,String category) {
        var result = repository.search(q.strip(),category.strip(),PageRequest.of(page, size, Sort.by("name")))
            .map(s -> new SkillResponse(s.getId(), s.getName(), s.getCategory(), s.getTaxonomyCode()));
        return new PageResponse<>(page, size, result.getTotalElements(), result.getContent());
    }
}



