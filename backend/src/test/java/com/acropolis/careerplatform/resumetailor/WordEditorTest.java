package com.acropolis.careerplatform.resumetailor;

import com.acropolis.careerplatform.resumetailor.dto.Analysis;
import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import com.acropolis.careerplatform.resumetailor.service.*;
import com.acropolis.careerplatform.resumetailor.service.WordEditor.*;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import org.apache.poi.xwpf.usermodel.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.web.server.ResponseStatusException;
import static com.acropolis.careerplatform.resumetailor.dto.Analysis.Section.*;
import static org.junit.jupiter.api.Assertions.*;

class WordEditorTest {
    private final WordEditor editor = new WordEditor();
    private static final Map<String,String> CATEGORIES = Map.of("Docker","DevOps","Python","Programming","Redis","Database");

    static Analysis analysis(byte[] cv) {
        var keywords = new ArrayList<Keyword>();
        for (String term : List.of("Docker","Python","Redis","Git","Linux","JUnit","AWS","C++","2027")) {
            keywords.add(new Keyword(term,null,Group.SUPPORTED,Set.of("ASSESSED"),
                term.equals("Git") ? Set.of("Lab") : Set.of()));
        }
        keywords.add(new Keyword("Kubernetes",null,Group.UNSUPPORTED,Set.of(),Set.of()));
        return new Analysis(1L,UUID.randomUUID(),"hash",Documents.resume("cv.docx",cv).spans(),keywords,null);
    }

    private byte[] sample() throws Exception {
        return DocumentsTest.word("Candidate","Career Objective: Build reliable software. Write tests.",
            "Technical Skills:", "Languages: Java", "Framework/Tools: Maven",
            "Project:", "Title: Lab - Technology (Java) Description: Built a portal.",
            "Education:", "Unchanged ".repeat(130));
    }

    @Test void rejectsUntrustedChangesAndRequiresProjectEvidence() throws Exception {
        var original=sample();
        var requests=List.of(new Request(0,CAREER_OBJECTIVE,List.of("Git")),
            new Request(4,TECHNICAL_SKILLS,List.of("Kubernetes")),
            new Request(4,TECHNICAL_SKILLS,List.of("2027")),
            new Request(4,TECHNICAL_SKILLS,List.of("ACME")),
            new Request(4,TECHNICAL_SKILLS,List.of("Docker improved speed by 50%")),
            new Request(3,TECHNICAL_SKILLS,List.of("Redis")),
            new Request(6,PROJECT_DESCRIPTION,List.of("Docker")));
        var result=editor.edit(original,analysis(original),requests,Set.of(),CATEGORIES);
        assertArrayEquals(original,result.docx());
        assertTrue(result.changes().isEmpty());
        var confirmed=editor.edit(original,analysis(original),requests,Set.of(requests.get(6)),CATEGORIES);
        assertEquals(1,confirmed.changes().size());
        assertEquals("Built a portal using Docker.",confirmed.changes().get(0).after());
        var git=new Request(6,PROJECT_TECHNOLOGY,List.of("Git"));
        assertEquals(1,editor.edit(original,analysis(original),List.of(git),Set.of(),CATEGORIES).changes().size());
    }

    @Test void enforcesSectionAndWordLimits() throws Exception {
        var original=sample();
        var items=List.of(new Request(1,CAREER_OBJECTIVE,List.of("Git","AWS","Linux","Docker")),
            new Request(6,PROJECT_TECHNOLOGY,List.of("Git","Linux","Docker")),
            new Request(4,TECHNICAL_SKILLS,List.of("Git","Linux","Docker","JUnit","AWS","C++","Python")));
        assertTrue(editor.edit(original,analysis(original),items,Set.copyOf(items),CATEGORIES).changes().isEmpty());
        var tiny=DocumentsTest.word("Technical Skills:", "Languages: Java");
        assertTrue(editor.edit(tiny,analysis(tiny),List.of(new Request(1,TECHNICAL_SKILLS,List.of("Python"))),
            Set.of(),CATEGORIES).changes().isEmpty());
    }

    @Test void preservesRunStyles() throws Exception {
        try (var d=new XWPFDocument();var b=new ByteArrayOutputStream()) {
            var p=d.createParagraph();
            var run=p.createRun();
            run.setFontFamily("Calibri");
            run.setFontSize(11);
            run.setItalic(true);
            run.setText("Career Objective: Build APIs. Keep this sentence.");
            d.createParagraph().createRun().setText("Education: "+"unchanged ".repeat(65));
            d.write(b);
            var original=b.toByteArray();
            var result=editor.edit(original,analysis(original),List.of(new Request(0,CAREER_OBJECTIVE,List.of("Docker"))),
                Set.of(),CATEGORIES);
            try (var parsed=new XWPFDocument(new ByteArrayInputStream(result.docx()))) {
                var runs=parsed.getParagraphs().get(0).getRuns();
                var keyword=runs.get(2);
                assertTrue(keyword.isBold());
                assertTrue(keyword.isItalic());
                assertEquals("Calibri",keyword.getFontFamily());
                assertEquals(11.0,keyword.getFontSizeAsDouble());
                assertEquals(". Keep this sentence.",runs.get(3).text());
                assertFalse(runs.get(3).isBold());
            }
        }
    }

    @Test void retriesOnceAndNeverReturnsExtraPages() throws Exception {
        byte[] original=sample();
        var proposals=List.of(new Request(3,TECHNICAL_SKILLS,List.of("Python")),new Request(4,TECHNICAL_SKILLS,List.of("Git")));
        var service=new LayoutCheckedEditor(editor,new OfficePreview(){
            public Preview render(byte[] file) {
                return new Preview(new byte[0],Documents.resume("test.docx",file).text().contains("Python")?2:1);
            }
        });
        var result=service.build(original,analysis(original),proposals,Set.of(),CATEGORIES);
        assertTrue(result.trimmed());
        assertEquals(1,result.result().changes().size());
        var overflow=new LayoutCheckedEditor(editor,new OfficePreview(){
            public Preview render(byte[] file) { return new Preview(new byte[0],Arrays.equals(file,original)?1:2); }
        });
        assertThrows(ResponseStatusException.class,()->overflow.build(original,analysis(original),proposals,Set.of(),CATEGORIES));
    }

    @Test @EnabledIfEnvironmentVariable(named="TAILOR_SAMPLE",matches=".+")
    void checksActualTemplateWithoutSavingChanges() throws Exception {
        byte[] original=Files.readAllBytes(Path.of(System.getenv("TAILOR_SAMPLE")));
        var a=analysis(original);
        var requests=List.of(new Request(6,CAREER_OBJECTIVE,List.of("Docker")),
            new Request(14,TECHNICAL_SKILLS,List.of("Python")),
            new Request(20,PROJECT_TECHNOLOGY,List.of("Git")),
            new Request(24,PROJECT_TECHNOLOGY,List.of("Linux")),
            new Request(24,PROJECT_DESCRIPTION,List.of("JUnit")));
        var result=editor.edit(original,a,requests,Set.copyOf(requests),CATEGORIES);
        assertEquals(5,result.changes().size());
        try (var old=new XWPFDocument(new ByteArrayInputStream(original));
             var updated=new XWPFDocument(new ByteArrayInputStream(result.docx()))) {
            assertEquals(old.getParagraphs().size(),updated.getParagraphs().size());
            for (int i=0;i<old.getParagraphs().size();i++) {
                var before=old.getParagraphs().get(i);
                var after=updated.getParagraphs().get(i);
                assertEquals(String.valueOf(before.getCTP().getPPr()),String.valueOf(after.getCTP().getPPr()));
                if (!Set.of(6,14,20,24).contains(i)) assertEquals(before.getText(),after.getText(),"Paragraph "+i);
                if (i==20 || i==24) assertTrue(after.getText().startsWith(before.getText().split("Technology")[0]));
            }
            assertFalse(updated.getParagraphs().get(14).getRuns().stream().filter(r->r.text().equals("Python"))
                .findFirst().orElseThrow().isBold());
        }
    }
}
