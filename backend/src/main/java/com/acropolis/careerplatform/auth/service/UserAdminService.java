package com.acropolis.careerplatform.auth.service;

import com.acropolis.careerplatform.auth.dto.UserAdminDtos.*;
import java.util.*;

public interface UserAdminService {
    List<UserResponse> list();
    UserResponse save(long owner,Long id,UserRequest v);
    void delete(long owner,long id);
}
