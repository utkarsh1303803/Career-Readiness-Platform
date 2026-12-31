package com.acropolis.careerplatform.resumetailor;

import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import com.acropolis.careerplatform.resumetailor.service.Documents;
import java.io.ByteArrayOutputStream;
import java.nio.file.*;
import java.util.List;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class DocumentsTest {
    static byte[] word(String... lines) throws Exception {
        try (var doc = new XWPFDocument(); var out = new ByteArrayOutputStream()) {
            for (String line : lines) doc.createParagraph().createRun().setText(line);
            doc.write(out);
            return out.toByteArray();
        }
    }

    @Test void restrictsEditableRanges() throws Exception {
        var data = word("Student", "Career Objective: Build APIs", "Academic Record:",
            "Database: locked", "Technical Skills:", "Languages: Java", "Minor Project:",
            "Title: Lab - Technology ( SQL )", "Description: Built reports", "Role: Developer",
            "Project:", "Title: Portal - Technology (Java) Description: Built forms",
            "Certifications:", "Description: locked");
        var parsed = Documents.resume("cv.DOCX", data);
        assertEquals(List.of("Build APIs","Java","SQL","Built reports","Java","Built forms"),
            parsed.spans().stream().map(Span::text).toList());
        assertTrue(Documents.jobText("job.docx",data).contains("Build APIs"));
    }

    @Test void noPdfOrInvalidResume() {
        for (String filename : List.of("cv.pdf","invalid.docx")) {
            var error = assertThrows(ResponseStatusException.class, () -> Documents.resume(filename,new byte[10]));
            assertEquals(422,error.getStatusCode().value());
        }
    }

    @Test @EnabledIfEnvironmentVariable(named="TAILOR_SAMPLE", matches=".+")
    void selectedWordTemplate() throws Exception {
        var path = Path.of(System.getenv("TAILOR_SAMPLE"));
        var resume = Documents.resume(path.toString(), Files.readAllBytes(path));
        var spans = resume.spans();
        assertEquals(10,spans.size());
        assertEquals(List.of(6,14,15,16,17,18,20,21,24,24),spans.stream().map(Span::paragraphId).toList());
        assertEquals(Section.CAREER_OBJECTIVE,spans.get(0).section());
        assertEquals(5,spans.stream().filter(s -> s.section()==Section.TECHNICAL_SKILLS).count());
        assertTrue(spans.get(6).text().contains("JWT"));
        assertTrue(spans.get(8).text().contains("PostgreSQL"));
        assertTrue(spans.get(9).text().startsWith("Developed"));
        assertTrue(spans.stream().noneMatch(s -> s.text().contains("Title:") || s.text().contains("Description:")));
    }
}
