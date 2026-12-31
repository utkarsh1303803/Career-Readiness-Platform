package com.acropolis.careerplatform.auth.service;

import java.time.Duration;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class RecoveryMail {
    private final String from,origin,key;
    private final RestClient client;
    public RecoveryMail(@Value("${RESEND_API_KEY:}") String key,@Value("${RESET_MAIL_FROM:}") String from,
                        @Value("${FRONTEND_ORIGIN:http://localhost:5173}") String origin){
        this.from=from.strip();
        this.origin=origin.strip().replaceFirst("/+$","");
        this.key=key.strip();
        var factory=new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(10));
        client=RestClient.builder().requestFactory(factory).build();
    }
    public boolean configured(){
        return !key.isBlank()&&!from.isBlank()&&origin.matches("https://[a-zA-Z0-9.-]+(:[0-9]+)?|http://localhost(:[0-9]+)?");
    }
    public void send(String email,String token){
        String url=origin+"/reset-password#token="+token;
        client.post().uri("https://api.resend.com/emails").headers(h->h.setBearerAuth(key))
            .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
            .body(Map.of("from",from,"to",java.util.List.of(email),"subject","Reset your Pathwise password",
                "text","Use this link within 15 minutes to set a new Pathwise password:\n\n"+url+
                    "\n\nThis link works once. If you did not request it, ignore this email."))
            .retrieve().toBodilessEntity();
    }
}
