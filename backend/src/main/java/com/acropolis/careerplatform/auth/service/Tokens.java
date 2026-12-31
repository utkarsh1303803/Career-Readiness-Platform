package com.acropolis.careerplatform.auth.service;

import com.acropolis.careerplatform.auth.entity.Account;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.*;
import java.util.*;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;

@Component
public class Tokens {
    private final JwtEncoder encoder;
    private final NimbusJwtDecoder decoder;

    public Tokens(@Value("${JWT_SECRET}") String secret) {
        var key = new SecretKeySpec(Base64.getDecoder().decode(secret), "HmacSHA256");
        if (key.getEncoded().length < 32) throw new IllegalArgumentException("JWT key too short");
        encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        decoder = NimbusJwtDecoder.withSecretKey(key).build();
        decoder.setJwtValidator(new JwtTimestampValidator(Duration.ZERO));
    }

    public String issue(Account account, String purpose, Instant expiry) {
        var claims = JwtClaimsSet.builder().subject(account.getId().toString())
            .id(UUID.randomUUID().toString()).issuedAt(Instant.now()).expiresAt(expiry)
            .claim("sv",account.sessionVersion).claim("role", account.role.name()).claim("purpose", purpose).build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    public Jwt verify(String token, String purpose) {
        Jwt jwt = decoder.decode(token);
        if (!purpose.equals(jwt.getClaimAsString("purpose"))) throw new BadJwtException("Wrong token type");
        return jwt;
    }
}
