package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.resumetailor.dto.Analysis;
import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import java.io.*;
import java.util.*;
import java.util.regex.Pattern;
import org.apache.poi.xwpf.usermodel.*;
import org.openxmlformats.schemas.wordprocessingml.x2006.main.CTRPr;
import org.springframework.stereotype.Component;

@Component
public class WordEditor {
    // Only server-built insertions are rendered. Never write arbitrary model text.
    public record Request(int paragraphId, Section section, List<String> terms, int manualCount) {
        public Request(int paragraphId, Section section, List<String> terms) { this(paragraphId,section,terms,0); }
        public Request { terms = List.copyOf(terms); }
    }
    public record Change(Request request, String before, String after) {}
    public record Result(byte[] docx, List<Change> changes) {}
    private record Addition(Span span, int position, String prefix, List<String> terms) {}

    private static final Pattern WORD = Pattern.compile("(?U)\\S+");
    private static final Set<String> LANGUAGES = Set.of("Java","SQL","Python","C","C++","C#","JavaScript",
        "TypeScript","Kotlin","Go","Rust","Bash","HTML","CSS");
    private static final Set<String> APIS = Set.of("REST APIs","JDBC","GraphQL","JWT","Microservices","Servlets");

    boolean fits(String line, String term, String category) {
        String label = line.substring(0,line.indexOf(':')).strip().toLowerCase(Locale.ROOT);
        if (LANGUAGES.contains(term)) return label.startsWith("language");
        if (APIS.contains(term)) return label.equals("backend & apis");
        if ("Database".equals(category)) return label.equals("database");
        if ("Programming".equals(category) || Set.of("Accessibility","Responsive design","Unit testing",
                "Integration testing","Cloud security","Serverless").contains(term)) return label.equals("core concepts");
        return !"Soft skills".equals(category) && label.equals("framework/tools");
    }

    private static int words(String text) {
        return Math.toIntExact(WORD.matcher(text).results().count());
    }

    public Result edit(byte[] original, Analysis analysis, List<Request> requested,
                       Set<Request> projectConfirmations, Map<String,String> categories) throws IOException {
        var source = Documents.resume("source.docx", original);
        if (!source.spans().equals(analysis.spans())) throw Documents.invalid("Resume changed. Analyse it again.");
        var supported = new HashMap<String,Keyword>();
        for (var k : analysis.keywords()) {
            if (k.group()==Group.SUPPORTED && !k.evidence().isEmpty()
                    && k.term().matches("[\\p{L}+#. /-]{1,80}")) supported.put(k.term(),k);
        }
        var counts = new HashMap<String,Integer>();
        var used = new HashSet<String>();
        var operations = new ArrayList<Addition>();
        var changes = new ArrayList<Change>();
        int changed = 0, total = words(source.text());
        try (var doc = new XWPFDocument(new ByteArrayInputStream(original))) {
            for (Request req : requested) {
                var span = source.spans().stream().filter(s -> s.paragraphId()==req.paragraphId()
                    && s.section()==req.section()).findFirst().orElse(null);
                if (span==null || req.terms().isEmpty()) continue;
                var terms = req.terms();
                int split=terms.size()-req.manualCount();
                if (split<0 || split>terms.size()) continue;
                var automatic=terms.subList(0,split);
                var manual=terms.subList(split,terms.size());
                if (!manual.isEmpty() && (span.section()!=Section.TECHNICAL_SKILLS ||
                        manual.stream().anyMatch(t->!t.matches("[\\p{L}\\p{N}+#. /-]{1,80}") ||
                          analysis.keywords().stream().noneMatch(k->k.term().equals(t) && k.group()!=Group.PRESENT)))) continue;
                if (new HashSet<>(terms).size()!=terms.size() || !supported.keySet().containsAll(automatic)) continue;
                String key = span.project()==null ? span.section().name() : "project:"+span.project();
                int limit = switch(span.section()) {
                    case CAREER_OBJECTIVE -> 3;
                    case TECHNICAL_SKILLS -> 6 + req.manualCount();
                    default -> 2;
                };
                if (counts.getOrDefault(key,0)+terms.size()>limit || terms.stream().anyMatch(t -> used.contains(key+":"+t))) continue;
                if (span.project()!=null && !projectConfirmations.contains(req)
                        && terms.stream().anyMatch(t -> !supported.get(t).projects().contains(span.project()))) continue;
                var paragraph = doc.getParagraphs().get(span.paragraphId());
                if (span.section()==Section.TECHNICAL_SKILLS && automatic.stream().anyMatch(t ->
                        !fits(paragraph.getText(),t,categories.get(t)))) continue;
                if (operations.stream().anyMatch(o -> o.span().equals(span))) continue;
                int offset = span.text().length();
                String prefix = ", ";
                if (span.section()==Section.CAREER_OBJECTIVE || span.section()==Section.PROJECT_DESCRIPTION) {
                    int stop = span.text().indexOf(". ");
                    if (stop>=0) offset=stop;
                    else if (span.text().endsWith(".")) offset--;
                    prefix = span.section()==Section.CAREER_OBJECTIVE ? ", with knowledge of " : " using ";
                }
                var display=new ArrayList<>(automatic);
                if (!manual.isEmpty()) {
                    if (automatic.isEmpty()) prefix=" | Additional skills: ";
                    else display.set(split-1,display.get(split-1)+" | Additional skills: "+manual.get(0));
                    display.addAll(automatic.isEmpty()?manual:manual.subList(1,manual.size()));
                }
                String insert = prefix + String.join(", ",display);
                int cost = words(insert.strip().replaceFirst("^,\\s*",""));
                if ((changed+cost)*10 >= total) continue;
                changed+=cost;
                counts.merge(key,terms.size(),Integer::sum);
                terms.forEach(t -> used.add(key+":"+t));
                operations.add(new Addition(span,span.start()+offset,prefix,display));
                changes.add(new Change(req,span.text(),span.text().substring(0,offset)+insert+span.text().substring(offset)));
            }
            if (changes.isEmpty()) return new Result(original.clone(),List.of());
            operations.sort(Comparator.comparingInt(Addition::position).reversed());
            for (var op : operations) insert(doc.getParagraphs().get(op.span().paragraphId()),op);
            var out = new ByteArrayOutputStream();
            doc.write(out);
            byte[] bytes = out.toByteArray();
            var after = Documents.resume("tailored.docx",bytes);
            for (var change : changes) {
                var req = change.request();
                if (after.spans().stream().noneMatch(s -> s.paragraphId()==req.paragraphId()
                        && s.section()==req.section() && s.text().equals(change.after())))
                    throw Documents.invalid("Could not preserve the resume layout.");
            }
            return new Result(bytes,List.copyOf(changes));
        }
    }

    private static void insert(XWPFParagraph p, Addition op) {
        int at = op.position();
        for (int i=0; i<p.getRuns().size(); i++) {
            var run = p.getRuns().get(i);
            String text = run.text();
            if (at>text.length()) { at-=text.length(); continue; }
            if (run instanceof XWPFHyperlinkRun || run.getCTR().sizeOfTArray()!=1 ||
                    !text.equals(run.getText(0)) || run.isVanish() || "FFFFFF".equalsIgnoreCase(run.getColor()))
                throw Documents.invalid("Unsupported formatting in an editable section.");
            String rest = text.substring(at);
            if (!rest.isEmpty()) run.setText(text.substring(0,at),0);
            int index = i+1;
            boolean bold = op.span().section()!=Section.TECHNICAL_SKILLS;
            for (int j=0;j<op.terms().size();j++) {
                copy(p,index++,run,j==0?op.prefix():", ",false);
                copy(p,index++,run,op.terms().get(j),bold);
            }
            if (!rest.isEmpty()) copy(p,index,run,rest,null);
            return;
        }
        throw Documents.invalid("Resume paragraph changed.");
    }

    private static void copy(XWPFParagraph p, int index, XWPFRun from, String text, Boolean bold) {
        var run = p.insertNewRun(index);
        if (from.getCTR().isSetRPr()) run.getCTR().setRPr((CTRPr)from.getCTR().getRPr().copy());
        if (bold!=null) run.setBold(bold);
        run.setText(text);
    }
}
