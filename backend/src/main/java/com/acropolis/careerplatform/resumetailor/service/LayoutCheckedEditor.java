package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.resumetailor.dto.Analysis;
import com.acropolis.careerplatform.resumetailor.service.WordEditor.*;
import java.util.*;
import java.io.IOException;
import org.springframework.stereotype.Service;

@Service
public class LayoutCheckedEditor {
    public record Output(Result result, OfficePreview.Preview preview, boolean trimmed) {}
    private final WordEditor editor;
    private final OfficePreview renderer;

    public LayoutCheckedEditor(WordEditor editor, OfficePreview renderer) {
        this.editor=editor;
        this.renderer=renderer;
    }

    public Output build(byte[] original, Analysis analysis, List<Request> proposals,
                        Set<Request> confirmations, Map<String,String> categories) throws IOException {
        Result first = editor.edit(original,analysis,proposals,confirmations,categories);
        var base = renderer.render(original);
        if (first.changes().isEmpty()) return new Output(first,base,false);
        var preview = renderer.render(first.docx());
        if (preview.pages()==base.pages()) return new Output(first,preview,false);
        if (preview.pages()>base.pages()) {
            // Only retain complete accepted suggestions. Never shorten student-authored text.
            var keep = first.changes().stream().map(Change::request)
                .sorted(Comparator.comparingInt(r -> String.join(" ",r.terms()).length()))
                .limit(first.changes().size()/2).toList();
            if (!keep.isEmpty()) {
                Result retry = editor.edit(original,analysis,keep,confirmations,categories);
                var trimmed = renderer.render(retry.docx());
                if (trimmed.pages()==base.pages()) return new Output(retry,trimmed,true);
            }
        }
        throw Documents.invalid("Changes would alter the page count. Choose fewer suggestions.");
    }
}
