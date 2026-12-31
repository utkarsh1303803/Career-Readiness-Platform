package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.resumetailor.dto.Analysis;
import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.InetSocketAddress;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class GroqGatewayTest {
    private final ObjectMapper mapper = new ObjectMapper();

    @Test void springAiUsesGroqCompatibleRequestAndStrictOptions() throws Exception {
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        var request=new AtomicReference<String>();
        var reply=new AtomicReference<>("{\"choices\":[0]}");
        server.createContext("/openai/v1/chat/completions",exchange -> {
            request.set(new String(exchange.getRequestBody().readAllBytes(),java.nio.charset.StandardCharsets.UTF_8));
            var bytes=mapper.writeValueAsBytes(Map.of("id","test","model","openai/gpt-oss-20b",
                "object","chat.completion","created",1,"choices",List.of(Map.of("index",0,"finish_reason","stop",
                "message",Map.of("role","assistant","content",reply.get())))));
            exchange.getResponseHeaders().set("Content-Type","application/json");
            exchange.sendResponseHeaders(200,bytes.length);
            try (var stream=exchange.getResponseBody()) { stream.write(bytes); }
        });
        server.start();
        try {
            var gateway=new GroqGateway(mapper,"fake-key","openai/gpt-oss-20b",
                "http://127.0.0.1:"+server.getAddress().getPort()+"/openai");
            var options=List.of(new AiGateway.Option(0,"TECHNICAL_SKILLS",2,"Java",List.of("SQL")));
            assertEquals(List.of(0),gateway.select(options).choices());
            var body=mapper.readTree(request.get());
            assertTrue(body.at("/response_format/json_schema/strict").asBoolean());
            assertEquals("json_schema",body.at("/response_format/type").asText());
            assertEquals(0.0,body.get("temperature").asDouble());
            assertEquals("openai/gpt-oss-20b",body.get("model").asText());
            reply.set("{\"choices\":[99]}");
            assertThrows(IllegalArgumentException.class,()->gateway.select(options));
        } finally { server.stop(0); }
    }

    @Test void limitsPayloadAndRetriesThenFallsBackToSkills() throws Exception {
        var attempts=new ArrayList<List<AiGateway.Option>>();
        AiGateway broken=new AiGateway() {
            public boolean enabled() { return true; }
            public Selection select(List<Option> options) {
                attempts.add(options);
                throw new IllegalStateException();
            }
        };
        byte[] cv;
        try (var doc=new XWPFDocument(); var out=new ByteArrayOutputStream()) {
            for (String line : List.of("Personal Info","Career Objective: Contact me at test@example.com.",
                    "Technical Skills:","Languages: SQL","Project:","Title: Portal - Technology (SQL)"))
                doc.createParagraph().createRun().setText(line);
            doc.write(out);
            cv=out.toByteArray();
        }
        var a=new Analysis(1L,UUID.randomUUID(),"job",Documents.resume("cv.docx",cv).spans(),
            List.of(new Keyword("Java",1L,Group.SUPPORTED,Set.of("ASSESSED"),Set.of()),
                new Keyword("Python",2L,Group.UNSUPPORTED,Set.of(),Set.of())),0.0);
        var service=new SuggestionService(broken,new WordEditor(),new KeywordClassifier());
        var plan=service.propose(cv,a,Map.of("Java","Programming","SQL","Database"));
        assertEquals(3,attempts.size());
        assertEquals("FALLBACK",plan.source());
        assertEquals(1,plan.requests().size());
        assertEquals(Section.TECHNICAL_SKILLS,plan.requests().get(0).section());
        assertEquals(List.of("Java"),plan.requests().get(0).terms());
        var payload=mapper.writeValueAsString(attempts);
        for (String excluded : List.of("Personal Info","test@example.com","Python","Portal","PROJECT_TECHNOLOGY"))
            assertFalse(payload.contains(excluded));
        var offline=new SuggestionService(new GroqGateway(mapper,"","unused"),new WordEditor(),new KeywordClassifier());
        assertEquals("NO_API_KEY",offline.propose(cv,a,Map.of()).source());
    }
}
