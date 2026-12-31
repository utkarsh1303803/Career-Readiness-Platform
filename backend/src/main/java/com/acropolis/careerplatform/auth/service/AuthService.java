package com.acropolis.careerplatform.auth.service;

import com.acropolis.careerplatform.auth.dto.AuthDtos.*;

public interface AuthService {
    UserResponse register(RegisterRequest request);
    TokenResponse login(LoginRequest request);
    TokenResponse refresh(RefreshRequest request);
    UserResponse me(long id);
    UserResponse sessionUser(long id,Number version);
}
