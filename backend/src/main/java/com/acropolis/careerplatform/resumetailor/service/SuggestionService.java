package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.resumetailor.dto.Analysis;
import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import com.acropolis.careerplatform.resumetailor.service.WordEditor.Request;
import java.io.*;
import java.util.*;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Service;
import static com.acropolis.careerplatform.resumetailor.dto.Analysis.Section.*;

@Service
public class SuggestionService {
    public record Plan(String source, List<Request> requests) {}
    private final AiGateway gateway;
    private final WordEditor editor;
    private final KeywordClassifier classifier;
    public SuggestionService(AiGateway gateway, WordEditor editor, KeywordClassifier classifier) {
        this.gateway=gateway;
        this.editor=editor;
        this.classifier=classifier;
    }

    public Plan propose(byte[] original, Analysis a, Map<String,String> categories) throws IOException {
        var options = new ArrayList<AiGateway.Option>();
        var spans = new ArrayList<Span>();
        try (var doc=new XWPFDocument(new ByteArrayInputStream(original))) {
            for (Span span : a.spans()) {
                var existing=classifier.extract(0,span.text(),categories.keySet()).terms().stream()
                    .filter(SuggestionService::safe).limit(12).toList();
                String line=doc.getParagraphs().get(span.paragraphId()).getText();
                for (Keyword k : a.keywords()) {
                    if (k.group()!=Group.SUPPORTED || k.evidence().isEmpty() || !safe(k.term())) continue;
                    if (span.section()==TECHNICAL_SKILLS && !editor.fits(line,k.term(),categories.get(k.term()))) continue;
                    if (span.project()!=null && !k.projects().contains(span.project())) continue;
                    spans.add(span);
                    options.add(new AiGateway.Option(options.size(),span.section().name(),span.paragraphId(),k.term(),existing));
                }
            }
        }
        if (options.isEmpty()) return new Plan("NO_SUPPORTED_EDITS",List.of());
        if (gateway.enabled()) {
            for (int attempt=0;attempt<3;attempt++) {
                try {
                    var ids=gateway.select(List.copyOf(options)).choices();
                    return new Plan("GROQ",group(options,spans,ids));
                } catch (RuntimeException failed) {
                    if (attempt<2) {
                        try { Thread.sleep(500L << attempt); }
                        catch (InterruptedException e) {
                            Thread.currentThread().interrupt();
                            throw new IOException("Generation interrupted.");
                        }
                    }
                }
            }
        }
        var fallback = options.stream().filter(o -> o.section().equals(TECHNICAL_SKILLS.name()))
            .map(AiGateway.Option::id).toList();
        return new Plan(gateway.enabled()?"FALLBACK":"NO_API_KEY",group(options,spans,fallback));
    }

    private static boolean safe(String term) {
        return term.matches("[\\p{L}+#. /-]{1,60}");
    }

    private static List<Request> group(List<AiGateway.Option> options,List<Span> spans,List<Integer> ids) {
        var bySpan = new LinkedHashMap<Span,List<String>>();
        var counts = new HashMap<String,Integer>();
        var used = new HashSet<String>();
        for (int id : ids) {
            var span=spans.get(id);
            String term=options.get(id).keyword();
            String scope=span.project()==null?span.section().name():"project:"+span.project();
            int limit=span.project()!=null?2:span.section()==TECHNICAL_SKILLS?6:3;
            if (counts.getOrDefault(scope,0)>=limit || !used.add(term)) continue;
            bySpan.computeIfAbsent(span,x -> new ArrayList<>()).add(term);
            counts.merge(scope,1,Integer::sum);
        }
        return bySpan.entrySet().stream().map(e -> new Request(e.getKey().paragraphId(),
            e.getKey().section(),e.getValue())).toList();
    }
}
