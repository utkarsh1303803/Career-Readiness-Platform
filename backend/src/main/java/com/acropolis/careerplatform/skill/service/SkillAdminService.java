package com.acropolis.careerplatform.skill.service;

import com.acropolis.careerplatform.skill.dto.SkillAdminDtos.*;
import java.util.*;

public interface SkillAdminService {
    List<SkillResponse> list();
    SkillResponse save(long owner,Long id,SkillRequest v);
    void delete(long owner,long id);
}
