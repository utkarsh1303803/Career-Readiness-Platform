package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.resumetailor.dto.Analysis.Span;
import com.acropolis.careerplatform.resumetailor.dto.Analysis.Section;
import java.io.*;
import java.util.*;
import java.util.regex.Pattern;
import java.util.zip.ZipInputStream;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class Documents {
    private Documents() {}
    public record Resume(String text, List<Span> spans) {}
    private static final Pattern OBJECTIVE = Pattern.compile("(?i)^\\s*career\\s+objective\\s*:\\s*");
    private static final Pattern SKILL = Pattern.compile("(?i)^\\s*(languages?|database|core concepts|backend\\s*&\\s*APIs|framework/tools)\\s*:\\s*");
    private static final Pattern TITLE = Pattern.compile("(?i)^\\s*title\\s*:\\s*(.+?)\\s*[-\\u2013\\u2014]\\s*technology\\s*\\(([^()]*)\\)");
    private static final Pattern DESCRIPTION = Pattern.compile("(?i)^\\s*description\\s*:\\s*");

    static ResponseStatusException invalid(String message) {
        return new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, message);
    }

    private static String extension(String name, byte[] bytes) {
        if (bytes.length > 5242880) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE);
        return name.toLowerCase(Locale.ROOT);
    }

    private static XWPFDocument open(byte[] bytes) throws IOException {
        int remaining = 32 * 1024 * 1024;
        int entries = 0;
        try (var zip = new ZipInputStream(new ByteArrayInputStream(bytes))) {
            byte[] buffer = new byte[8192];
            for (var entry = zip.getNextEntry(); entry != null; entry = zip.getNextEntry()) {
                if (++entries > 1000 || entry.getName().toLowerCase(Locale.ROOT).endsWith("vbaproject.bin"))
                    throw new IOException();
                for (int n; (n = zip.read(buffer)) != -1;) {
                    remaining -= n;
                    if (remaining < 0) throw new IOException();
                }
            }
        }
        if (entries == 0) throw new IOException();
        return new XWPFDocument(new ByteArrayInputStream(bytes));
    }

    public static String jobText(String filename, byte[] bytes) {
        String name = extension(filename, bytes);
        try {
            String text;
            if (name.endsWith(".pdf")) {
                try (var pdf = Loader.loadPDF(bytes)) {
                    if (pdf.isEncrypted() || pdf.getNumberOfPages() > 50) throw new IOException();
                    text = new PDFTextStripper().getText(pdf);
                }
            } else if (name.endsWith(".docx")) {
                try (var doc = open(bytes); var extractor = new XWPFWordExtractor(doc)) {
                    text = extractor.getText();
                }
            } else throw new IOException();
            if (!text.isBlank()) return text.strip();
        } catch (IOException | RuntimeException ignored) {
            // Do not expose document content or parser diagnostics.
        }
        throw invalid("Provide a readable PDF or DOCX job description.");
    }

    public static Resume resume(String filename, byte[] bytes) {
        if (!extension(filename, bytes).endsWith(".docx"))
            throw invalid("Upload a Word (.docx) resume to tailor it for this job.");
        try (var doc = open(bytes); var extractor = new XWPFWordExtractor(doc)) {
            List<Span> spans = new ArrayList<>();
            boolean skills = false, projects = false;
            String project = null;
            var paragraphs = doc.getParagraphs();
            for (int i = 0; i < paragraphs.size(); i++) {
                String line = paragraphs.get(i).getText();
                if (line.isBlank()) continue;
                var objective = OBJECTIVE.matcher(line);
                var skill = SKILL.matcher(line);
                var title = TITLE.matcher(line);
                if (objective.find()) {
                    add(spans, i, line, objective.end(), line.length(), Section.CAREER_OBJECTIVE, null);
                } else if (line.strip().matches("(?i)technical skills\\s*:?")) {
                    skills = true;
                    projects = false;
                    continue;
                } else if (skills && skill.find()) {
                    add(spans, i, line, skill.end(), line.length(), Section.TECHNICAL_SKILLS, null);
                    continue;
                } else if (line.strip().matches("(?i)(minor )?projects?\\s*:?")) {
                    projects = true;
                    skills = false;
                    project = null;
                    continue;
                } else if (projects && title.find()) {
                    project = title.group(1).strip();
                    add(spans, i, line, title.start(2), title.end(2), Section.PROJECT_TECHNOLOGY, project);
                    var inline = DESCRIPTION.matcher(line).region(title.end(), line.length());
                    if (inline.find()) add(spans, i, line, inline.end(), line.length(), Section.PROJECT_DESCRIPTION, project);
                    continue;
                } else if (projects && project != null) {
                    var description = DESCRIPTION.matcher(line);
                    if (description.find()) {
                        add(spans, i, line, description.end(), line.length(), Section.PROJECT_DESCRIPTION, project);
                        continue;
                    }
                }
                skills = false;
                projects = false;
            }
            if (spans.isEmpty()) throw invalid("No supported resume sections found.");
            return new Resume(extractor.getText(), List.copyOf(spans));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException | RuntimeException ignored) {
            throw invalid("The resume could not be read. Upload a valid Word (.docx) file.");
        }
    }

    private static void add(List<Span> spans, int id, String line, int start, int end, Section section, String project) {
        while (end > start && Character.isWhitespace(line.charAt(end - 1))) end--;
        while (start < end && Character.isWhitespace(line.charAt(start))) start++;
        if (end > start) spans.add(new Span(id, start, end, section, project, line.substring(start, end)));
    }
}
