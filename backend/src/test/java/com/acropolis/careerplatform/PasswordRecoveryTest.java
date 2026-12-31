package com.acropolis.careerplatform;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.*;
import org.testcontainers.containers.PostgreSQLContainer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Testcontainers
@SpringBootTest
@AutoConfigureMockMvc
class PasswordRecoveryTest {
    @Container static PostgreSQLContainer<?> db=new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void config(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url",db::getJdbcUrl);
        registry.add("spring.datasource.username",db::getUsername);
        registry.add("spring.datasource.password",db::getPassword);
        registry.add("JWT_SECRET",()->java.util.Base64.getEncoder().encodeToString(new byte[32]));
    }

    @Autowired MockMvc mvc;

    @org.springframework.boot.test.mock.mockito.MockBean
    com.acropolis.careerplatform.auth.service.RecoveryMail mail;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;
    @Autowired com.fasterxml.jackson.databind.ObjectMapper mapper;
    private String call(String path,java.util.Map<String,String> body,int expected) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/auth/"+path)
            .contentType("application/json").content(mapper.writeValueAsBytes(body)))
            .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }
    @Test void singleUseAndRevocation() throws Exception {
        String email="sample@example.invalid";
        var login=java.util.Map.of("email",email,"password","Sample-Secret-123");
        call("register",java.util.Map.of("name","Sample","email",email,"password",login.get("password")),201);
        var session=mapper.readTree(call("login",login,200));
        var access="Bearer "+session.get("accessToken").asText();
        mvc.perform(get("/api/v1/auth/me").header("Authorization",access)).andExpect(status().isOk());
        var forgot=java.util.Map.of("email",email);
        call("forgot-password",forgot,503);
        org.mockito.Mockito.when(mail.configured()).thenReturn(true);
        call("forgot-password",java.util.Map.of("email","unknown@example.invalid"),202);
        call("forgot-password",forgot,202);
        call("forgot-password",forgot,202);
        var token=org.mockito.ArgumentCaptor.forClass(String.class);
        org.mockito.Mockito.verify(mail,org.mockito.Mockito.timeout(5000)).send(org.mockito.Mockito.eq(email),token.capture());
        String raw=token.getValue();
        org.junit.jupiter.api.Assertions.assertNotEquals(raw,jdbc.queryForObject("select reset_hash from users where email=?",String.class,email));
        var reset=java.util.Map.of("token",raw,"password","Replacement-123");
        call("reset-password",java.util.Map.of("token",raw,"password","short"),400);
        call("reset-password",java.util.Map.of("token","x".repeat(43),"password","Replacement-123"),400);
        jdbc.update("update users set reset_until=now()-interval '1 minute' where email=?",email);
        call("reset-password",reset,400);
        jdbc.update("update users set reset_until=now()+interval '1 minute' where email=?",email);
        call("reset-password",reset,204);
        call("reset-password",reset,400);
        call("login",login,401);
        mvc.perform(get("/api/v1/auth/me").header("Authorization",access)).andExpect(status().isUnauthorized());
        call("refresh",java.util.Map.of("refreshToken",session.get("refreshToken").asText()),401);
        var fresh=mapper.readTree(call("login",java.util.Map.of("email",email,"password","Replacement-123"),200));
        mvc.perform(get("/api/v1/auth/me").header("Authorization","Bearer "+fresh.get("accessToken").asText())).andExpect(status().isOk());
    }
}
