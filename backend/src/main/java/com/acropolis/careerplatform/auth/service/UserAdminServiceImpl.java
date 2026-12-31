package com.acropolis.careerplatform.auth.service;

import com.acropolis.careerplatform.auth.dto.UserAdminDtos.*;
import java.util.*;
import com.acropolis.careerplatform.auth.entity.*;
import com.acropolis.careerplatform.auth.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class UserAdminServiceImpl implements UserAdminService {
    private final AccountRepository repo;

    public UserAdminServiceImpl(AccountRepository repo) {
        this.repo=repo;
    }

    private Account row(long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    private UserResponse dto(Account r) {
        return new UserResponse(r.getId(),r.name,r.email,r.role,r.active);
    }

    @Transactional(readOnly=true)
    public List<UserResponse> list() {
        return repo.findAll(org.springframework.data.domain.Sort.by("id")).stream().map(this::dto).toList();
    }

    public UserResponse save(long owner,Long id,UserRequest v) {
        var r = id==null ? new Account() : row(id);
        if (id!=null && id==owner) throw new ResponseStatusException(CONFLICT);
        if (id!=null && v.password()!=null && !v.password().isEmpty()) throw new ResponseStatusException(BAD_REQUEST);
        if (id==null) {
            if (v.password()==null || v.password().isBlank() || v.password().length()<8
                || v.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)
                throw new ResponseStatusException(BAD_REQUEST);
            r.passwordHash = new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().encode(v.password());
        }
        r.name=v.name().strip();
        r.email=v.email().toLowerCase(Locale.ROOT);
        r.role=v.role();
        r.active=v.active();
        return dto(repo.saveAndFlush(r));
    }

    public void delete(long owner,long id) {
        if (id==owner) throw new ResponseStatusException(CONFLICT);
        row(id).active=false;
    }
}

