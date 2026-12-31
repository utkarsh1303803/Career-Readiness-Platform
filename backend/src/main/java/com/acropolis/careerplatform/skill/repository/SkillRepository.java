package com.acropolis.careerplatform.skill.repository;

import com.acropolis.careerplatform.skill.entity.Skill;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SkillRepository extends JpaRepository<Skill, Long> {
    @org.springframework.data.jpa.repository.Query("select s from Skill s where " +
        "(:q='' or lower(s.name) like lower(concat('%',:q,'%'))) and " +
        "(:category='' or lower(s.category)=lower(:category))")
    org.springframework.data.domain.Page<Skill> search(String q,String category,
        org.springframework.data.domain.Pageable page);
}

