package com.acropolis.careerplatform.resumetailor;

import com.acropolis.careerplatform.resumetailor.service.*;
import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.*;
import java.util.*;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class KeywordClassifierTest {
    private final KeywordClassifier classifier = new KeywordClassifier();

    @Test void evidenceIsStudentAndProjectSpecific() throws Exception {
        var resume = Documents.resume("cv.docx", DocumentsTest.word(
            "Career Objective: JavaScript and RESTful APIs", "Technical Skills:", "Database: MySQL",
            "Minor Project:", "Title: LabFlow - Technology (Hibernate)"));
        var catalog = Map.of("Java",1L,"SQL",2L,"PostgreSQL",3L,"Hibernate",4L,"Docker",5L,"AWS",6L);
        String text="Java SQL PostgreSQL Hibernate Spring Data JPA REST API JSON Web Token Docker AWS";
        var jd = classifier.extract(7,text,catalog.keySet());
        assertSame(jd,classifier.extract(7,text,catalog.keySet()));
        assertNotEquals(jd.hash(),classifier.extract(7,text+" JWT",catalog.keySet()).hash());
        var profile = new ResumeResponse(null,null,null,null,null,null,null,null,null,null,null,
            List.of(new ResumeSkill("Docker",4,"ASSESSED",null)),
            List.of(new ProjectResponse(3L,"Portal","JWT authentication",null)),
            List.of(new CertificationResponse(1L,"AWS Foundations","Sample",null,null)));
        var results = classifier.classify(jd,catalog,resume,profile).stream()
            .collect(Collectors.toMap(Keyword::term,k -> k));
        for (var term : List.of("SQL","Java","PostgreSQL","Spring Data JPA"))
            assertEquals(Group.UNSUPPORTED,results.get(term).group());
        for (var term : List.of("Hibernate","REST APIs"))
            assertEquals(Group.PRESENT,results.get(term).group());
        for (var term : List.of("JWT","Docker","AWS"))
            assertEquals(Group.SUPPORTED,results.get(term).group());
        assertEquals(Set.of("Portal"),results.get("JWT").projects());
        assertEquals(Set.of("LabFlow"),results.get("Hibernate").projects());
        assertTrue(results.get("Docker").projects().isEmpty());
    }

    @Test void matchesGoodToHaveSkillsOutsideAssessmentCatalog() throws Exception {
        var jd=classifier.extract(17,"Core Java, Collections, Streams, Spring MVC, GitHub, Exception Handling. "
            +"Good to Have: Spring Cloud, Eureka, OpenFeign and API Gateway. "
            +"Kafka or RabbitMQ, Apache Kafka, cloud deployment and system design, dependency injection.",
            Set.of("Java","Apache Kafka"));
        assertEquals(1,jd.terms().stream().filter(t->t.contains("Kafka")).count());
        assertTrue(jd.terms().containsAll(List.of("Kafka","RabbitMQ","Spring Cloud","Eureka","OpenFeign",
            "API Gateway","GitHub","Java Collections","Java Streams","Spring MVC","Exception Handling",
            "Dependency Injection","Cloud Deployment","System Design")));
        var resume=Documents.resume("cv.docx",DocumentsTest.word("Career Objective: Apache Kafka developer",
            "Technical Skills:", "Languages: Java"));
        var profile=new ResumeResponse(null,null,null,null,null,null,null,null,null,null,null,List.of(),
            List.of(new ProjectResponse(1L,"Service","Used Netflix Eureka",null)),List.of());
        var result=classifier.classify(jd,Map.of("Apache Kafka",42L),resume,profile).stream()
            .collect(Collectors.toMap(Keyword::term,k->k));
        assertEquals(Group.PRESENT,result.get("Kafka").group());
        assertEquals(42L,result.get("Kafka").skillId());
        assertEquals(Group.SUPPORTED,result.get("Eureka").group());
        assertEquals(Group.UNSUPPORTED,result.get("RabbitMQ").group());
        assertNull(result.get("RabbitMQ").skillId());
        assertTrue(classifier.extract(18,"Kafkaesque video streams and art collections",Set.of()).terms().isEmpty());
    }

    @Test void punctuationAndCacheKeys() {
        var catalog = Set.of("C","C++","C#","Java");
        var jd = classifier.extract(1,"C++, C# and JavaScript",catalog);
        assertEquals(Set.of("C++","C#"),Set.copyOf(jd.terms()));
        assertEquals(List.of("JavaScript"),classifier.extract(1,"C++, C# and JavaScript",Set.of("JavaScript")).terms());
    }

    @Test void extractsPdfJobText() throws Exception {
        try (var doc = new org.apache.pdfbox.pdmodel.PDDocument();
             var output = new java.io.ByteArrayOutputStream()) {
            var page = new org.apache.pdfbox.pdmodel.PDPage();
            doc.addPage(page);
            try (var stream = new org.apache.pdfbox.pdmodel.PDPageContentStream(doc,page)) {
                stream.beginText();
                stream.setFont(new org.apache.pdfbox.pdmodel.font.PDType1Font(
                    org.apache.pdfbox.pdmodel.font.Standard14Fonts.FontName.HELVETICA),12);
                stream.newLineAtOffset(40,700);
                stream.showText("Java Backend Developer");
                stream.endText();
            }
            doc.save(output);
            assertEquals("Java Backend Developer",Documents.jobText("jd.pdf",output.toByteArray()));
        }
    }
}
