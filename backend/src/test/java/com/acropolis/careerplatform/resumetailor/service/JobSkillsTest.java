package com.acropolis.careerplatform.resumetailor.service;

import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JobSkillsTest {
    private final GroqGateway groq=mock(GroqGateway.class);
    private final JobSkills jobs=new JobSkills(groq,new KeywordClassifier());

    @Test void discoversUnknownTermsAndRejectsInventedSkills() {
        String text="Required: Core Java, Java 8+, JWT Authentication, Grafana, K8s\nGood to have: Apache Kafka or NATS";
        when(groq.enabled()).thenReturn(true);
        when(groq.extractSkills(text)).thenReturn(new GroqGateway.Skills(
            List.of("Core Java","Java 8+","JWT Authentication","Grafana","grafana","K8s","Go","Rust"),List.of("Apache Kafka","NATS")));
        var result=jobs.extract(1,text,List.of("Java"),Set.of("Java"));
        assertTrue(result.ai());
        assertEquals(List.of("Grafana","Java","JWT","Kafka","Kubernetes","NATS"),result.description().terms());
        assertEquals(Set.of("Kafka","NATS"),result.preferred());
        jobs.extract(1,text,List.of("Java"),Set.of("Java"));
        verify(groq,times(1)).extractSkills(text);
    }

    @Test void fallbackRespectsSectionsAndExplicitRequirements() {
        String text="## 1. Good to Have Skills\n- RabbitMQ, Kafka\n## 2. Required skills\n- Java";
        when(groq.enabled()).thenReturn(true);
        when(groq.extractSkills(text)).thenThrow(new IllegalStateException());
        var result=jobs.extract(2,text,List.of("Kafka"),Set.of("Java"));
        assertFalse(result.ai());
        assertEquals(Set.of("RabbitMQ"),result.preferred());
        assertEquals(List.of("Java","Kafka","RabbitMQ"),result.description().terms());
    }
}
