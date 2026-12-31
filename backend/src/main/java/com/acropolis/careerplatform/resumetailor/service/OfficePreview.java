package com.acropolis.careerplatform.resumetailor.service;

import java.io.*;
import java.nio.file.*;
import java.util.Comparator;
import java.util.concurrent.TimeUnit;
import org.apache.pdfbox.Loader;
import org.springframework.stereotype.Component;

@Component
public class OfficePreview {
    public record Preview(byte[] pdf, int pages) {}

    public Preview render(byte[] docx) throws IOException {
        Path dir = Files.createTempDirectory("tailor-");
        try {
            Path input = Files.write(dir.resolve("resume.docx"),docx);
            var builder = new ProcessBuilder("libreoffice","--headless","--norestore","--nodefault",
                "-env:UserInstallation="+dir.resolve("profile").toUri(),
                "--convert-to","pdf:writer_pdf_Export","--outdir",dir.toString(),input.toString());
            builder.environment().put("HOME",dir.toString());
            var process = builder.redirectOutput(ProcessBuilder.Redirect.DISCARD)
                .redirectError(ProcessBuilder.Redirect.DISCARD).start();
            try {
                if (!process.waitFor(45,TimeUnit.SECONDS) || process.exitValue()!=0)
                    throw new IOException("Could not render the resume.");
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("Preview interrupted.",e);
            } finally {
                if (process.isAlive()) {
                    process.descendants().forEach(ProcessHandle::destroyForcibly);
                    process.destroyForcibly();
                }
            }
            Path output = dir.resolve("resume.pdf");
            if (!Files.exists(output) || Files.size(output)>20*1024*1024)
                throw new IOException("Invalid PDF preview.");
            byte[] pdf = Files.readAllBytes(output);
            try (var document = Loader.loadPDF(pdf)) {
                if (document.getNumberOfPages()<1) throw new IOException("Empty PDF preview.");
                return new Preview(pdf,document.getNumberOfPages());
            }
        } finally {
            try (var files = Files.walk(dir)) {
                for (Path path : files.sorted(Comparator.reverseOrder()).toList()) Files.deleteIfExists(path);
            }
        }
    }
}
