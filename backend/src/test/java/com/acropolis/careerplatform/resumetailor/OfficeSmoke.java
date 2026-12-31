package com.acropolis.careerplatform.resumetailor;

import com.acropolis.careerplatform.resumetailor.dto.Analysis;
import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import com.acropolis.careerplatform.resumetailor.service.*;
import com.acropolis.careerplatform.resumetailor.service.WordEditor.Request;
import java.nio.file.*;
import java.util.*;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.rendering.PDFRenderer;
import javax.imageio.ImageIO;
import static com.acropolis.careerplatform.resumetailor.dto.Analysis.Section.*;

// Standalone, offline smoke test run in the backend image with a read-only DOCX mount.
public class OfficeSmoke {
    public static void main(String[] args) throws Exception {
        byte[] input = Files.readAllBytes(Path.of("/sample.docx"));
        var source = Documents.resume("source.docx",input);
        var requests = List.of(new Request(6,CAREER_OBJECTIVE,List.of("Docker")),
            new Request(14,TECHNICAL_SKILLS,List.of("Python")),
            new Request(20,PROJECT_TECHNOLOGY,List.of("Git")),
            new Request(24,PROJECT_TECHNOLOGY,List.of("Linux")),
            new Request(24,PROJECT_DESCRIPTION,List.of("JUnit")));
        var keywords = requests.stream().map(r -> new Keyword(r.terms().get(0),null,
            Group.SUPPORTED,Set.of("TEST_ONLY"),Set.of())).toList();
        var analysis = new Analysis(1L,UUID.randomUUID(),"test",source.spans(),keywords,null);
        var renderer = new OfficePreview();
        var service = new LayoutCheckedEditor(new WordEditor(),renderer);
        var result = service.build(input,analysis,requests,Set.copyOf(requests),Map.of("Python","Programming"));
        if (result.result().changes().isEmpty()) throw new AssertionError("No changes applied");
        System.out.printf("Pages preserved: %d, accepted: %d, trimmed: %b%n",result.preview().pages(),
            result.result().changes().size(),result.trimmed());
        if (Files.isDirectory(Path.of("/inspect"))) {
            try (var pdf = Loader.loadPDF(result.preview().pdf())) {
                var view = new PDFRenderer(pdf);
                for (int i=0;i<pdf.getNumberOfPages();i++)
                    ImageIO.write(view.renderImageWithDPI(i,72),"png",Path.of("/inspect/page-"+i+".png").toFile());
            }
        }
    }
}
