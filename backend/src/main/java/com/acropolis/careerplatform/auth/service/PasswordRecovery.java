package com.acropolis.careerplatform.auth.service;

import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import jakarta.annotation.PreDestroy;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
public class PasswordRecovery {
    private final JdbcTemplate db;
    private final RecoveryMail mail;
    private final SecureRandom random=new SecureRandom();
    private final BCryptPasswordEncoder passwords=new BCryptPasswordEncoder();
    private final ThreadPoolExecutor queue=new ThreadPoolExecutor(1,2,30,TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(64));
    private final com.github.benmanes.caffeine.cache.Cache<String,Boolean> recent=
        com.github.benmanes.caffeine.cache.Caffeine.newBuilder().maximumSize(10000)
            .expireAfterWrite(java.time.Duration.ofMinutes(1)).build();

    public PasswordRecovery(JdbcTemplate db,RecoveryMail mail) {
        this.db=db;
        this.mail=mail;
    }

    @PreDestroy
    void stop(){queue.shutdownNow();}

    static String digest(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {throw new IllegalStateException(e);}
    }

    public void request(String address) {
        if(!mail.configured()) throw new ResponseStatusException(SERVICE_UNAVAILABLE);
        String email=address.strip().toLowerCase(Locale.ROOT);
        if(recent.asMap().putIfAbsent(digest(email),true)!=null)return;
        try {
            queue.execute(()->{
                try { deliver(email); }
                catch(RuntimeException failure) {
                    org.slf4j.LoggerFactory.getLogger(PasswordRecovery.class).warn("Password reset delivery failed. Check the mail provider and database.");
                }
            });
        }catch(RejectedExecutionException busy){throw new ResponseStatusException(SERVICE_UNAVAILABLE);}
    }

    void deliver(String email) {
        byte[] bytes=new byte[32];
        random.nextBytes(bytes);
        String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String hash=digest(token);
        int changed=db.update("""
            UPDATE users SET reset_hash=?, reset_until=now()+interval '15 minutes',reset_email=email
            WHERE email=? AND active AND (reset_until IS NULL OR reset_until<=now()+interval '14 minutes')
            """,hash,email);
        if(changed==0)return;
        try {mail.send(email,token);}
        catch(RuntimeException failed){
            db.update("UPDATE users SET reset_hash=null,reset_email=null,reset_until=null WHERE reset_hash=?",hash);
            throw failed;
        }
    }

    @Transactional
    public void reset(String token,String password) {
        if(password.getBytes(StandardCharsets.UTF_8).length>72)throw new ResponseStatusException(BAD_REQUEST);
        var ids=db.queryForList("""
            SELECT id FROM users WHERE reset_hash=? AND reset_until>now() AND active
                AND reset_email=email FOR UPDATE
            """,Long.class,digest(token));
        if(ids.size()!=1)throw new ResponseStatusException(BAD_REQUEST);
        long user=ids.get(0);
        db.update("""
            UPDATE users SET password_hash=?, session_version=session_version+1,
            reset_hash=null,reset_email=null,reset_until=null,updated_at=now() WHERE id=?
            """,passwords.encode(password),user);
        db.update("DELETE FROM refresh_token WHERE user_id=?",user);
    }
}
