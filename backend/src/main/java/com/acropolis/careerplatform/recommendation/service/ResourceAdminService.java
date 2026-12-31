package com.acropolis.careerplatform.recommendation.service;

import com.acropolis.careerplatform.recommendation.dto.ResourceAdminDtos.*;
import java.util.*;

public interface ResourceAdminService {
    List<ResourceResponse> list();
    ResourceResponse save(long owner,Long id,ResourceRequest v);
    void delete(long owner,long id);
}
