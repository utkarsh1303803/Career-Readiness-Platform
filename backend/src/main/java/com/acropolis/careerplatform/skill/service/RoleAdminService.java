package com.acropolis.careerplatform.skill.service;

import com.acropolis.careerplatform.skill.dto.RoleAdminDtos.*;
import java.util.*;

public interface RoleAdminService {
    List<RoleResponse> list();
    RoleResponse save(long owner,Long id,RoleRequest v);
    void delete(long owner,long id);
}
