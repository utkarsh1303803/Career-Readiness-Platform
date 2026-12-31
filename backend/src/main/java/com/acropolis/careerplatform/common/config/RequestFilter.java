package com.acropolis.careerplatform.common.config;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.slf4j.MDC;
import java.util.UUID;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;

@Component
@org.springframework.core.annotation.Order(org.springframework.core.Ordered.HIGHEST_PRECEDENCE)
public class RequestFilter extends OncePerRequestFilter {
    protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws IOException,ServletException {
        String id=UUID.randomUUID().toString();
        res.setHeader("X-Request-Id",id);
        try (var scope=MDC.putCloseable("requestId",id)) {
            chain.doFilter(req,res);
        }
    }
}
