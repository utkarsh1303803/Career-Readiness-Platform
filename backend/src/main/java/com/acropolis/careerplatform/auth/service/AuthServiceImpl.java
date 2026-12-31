package com.acropolis.careerplatform.auth.service;

import com.acropolis.careerplatform.auth.dto.AuthDtos.*;
import com.acropolis.careerplatform.auth.entity.*;
import com.acropolis.careerplatform.auth.repository.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class AuthServiceImpl implements AuthService {
    private final AccountRepository accounts;
    private final TokenRepository sessions;
    private final Tokens tokens;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();
    private final String dummy = passwords.encode(UUID.randomUUID().toString());

    public AuthServiceImpl(AccountRepository accounts, TokenRepository sessions, Tokens tokens) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.tokens = tokens;
    }

    private void checkLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(BAD_REQUEST, "Password exceeds 72 bytes");
    }

    public UserResponse register(RegisterRequest request) {
        checkLength(request.password());
        var account = new Account();
        account.name = request.name().strip();
        account.email = request.email().toLowerCase(Locale.ROOT);
        account.passwordHash = passwords.encode(request.password());
        try {
            return describe(accounts.saveAndFlush(account));
        } catch (DataIntegrityViolationException duplicate) {
            throw new ResponseStatusException(CONFLICT, "Account already exists");
        }
    }

    public TokenResponse login(LoginRequest request) {
        checkLength(request.password());
        var account = accounts.findByEmail(request.email().toLowerCase(Locale.ROOT)).orElse(null);
        if (!passwords.matches(request.password(), account == null ? dummy : account.passwordHash)
                || account == null || !account.active) throw denied();
        return issue(account);
    }

    public TokenResponse refresh(RefreshRequest request) {
        try {
            var jwt = tokens.verify(request.refreshToken(), "refresh");
            if (sessions.consume(hash(request.refreshToken())) != 1) throw denied();
            var account = active(Long.parseLong(jwt.getSubject()));
            checkVersion(account,jwt.getClaim("sv"));
            if (!account.role.name().equals(jwt.getClaimAsString("role"))) throw denied();
            return issue(account);
        } catch (JwtException invalid) {
            throw denied();
        }
    }

    private TokenResponse issue(Account account) {
        Instant now = Instant.now();
        var row = new RefreshToken();
        row.userId = account.getId();
        row.expiresAt = now.plus(Duration.ofDays(7));
        String refresh = tokens.issue(account, "refresh", row.expiresAt);
        row.tokenHash = hash(refresh);
        sessions.save(row);
        return new TokenResponse(tokens.issue(account, "access", now.plusSeconds(900)), refresh, 900);
    }

    private String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private ResponseStatusException denied() { return new ResponseStatusException(UNAUTHORIZED); }

    private void checkVersion(Account user,Number version) {
        if(user.sessionVersion!=(version==null?0:version.longValue()))throw denied();
    }

    @Transactional(readOnly=true)
    public UserResponse sessionUser(long id,Number version){
        var user=active(id);
        checkVersion(user,version);
        return describe(user);
    }

    private Account active(long id) {
        return accounts.findById(id).filter(a -> a.active).orElseThrow(this::denied);
    }

    private UserResponse describe(Account a) {
        return new UserResponse(a.getId(), a.name, a.email, a.role);
    }

    @Transactional(readOnly = true)
    public UserResponse me(long id) { return describe(active(id)); }
}
