package com.acropolis.careerplatform.resumetailor.service;

import com.github.benmanes.caffeine.cache.*;
import java.time.Duration;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

@Service
public class JobSkills {
    private final GroqGateway groq;
    private final KeywordClassifier classifier;
    private final Cache<String,GroqGateway.Skills> cache=Caffeine.newBuilder()
        .maximumSize(500).expireAfterWrite(Duration.ofHours(24)).build();

    public JobSkills(GroqGateway groq, KeywordClassifier classifier) {
        this.groq=groq;
        this.classifier=classifier;
    }

    record Result(KeywordClassifier.Description description, Set<String> preferred, boolean ai) {}
    private static final Pattern OPTIONAL=Pattern.compile(
        "(?i)^(?:good.to.have|nice.to.have|preferred|optional|bonus|desirable)\\b");
    private static final Pattern END=Pattern.compile(
        "(?i)^(?:\\d+[.)] +)?(?:required|mandatory|must.have|key responsibilities|education\\w*|interview|qualifications|benefits|practical expectations|experience|about the role)\\b");
    private static final Pattern TERM=Pattern.compile("[\\p{L}\\p{N}.][\\p{L}\\p{N}+#./ -]{0,59}");

    Result extract(long id,String description,List<String> requirements,Set<String> names) {
        String text=description+String.join("",requirements.stream().map(r->"\n"+r).toList());
        var base=classifier.extract(id,text,names);
        GroqGateway.Skills skills=null;
        if (groq.enabled() && !description.isBlank()) {
            try {
                skills=cache.get(base.hash(),key->groq.extractSkills(description
                    .replaceAll("[^\\s@]+@[^\\s@]+|https?://\\S+|\\+?\\d[\\d ()-]{8,}\\d"," ")));
            } catch (RuntimeException unavailable) {
                Throwable cause=unavailable;
                while (cause.getCause()!=null && cause.getCause()!=cause) cause=cause.getCause();
                var status=Pattern.compile("\\b(4[0-9]{2}|5[0-9]{2})\\b").matcher(String.valueOf(unavailable.getMessage()));
                org.slf4j.LoggerFactory.getLogger(JobSkills.class).warn(
                    "Groq JD fallback: {} / {}, status {}",unavailable.getClass().getSimpleName(),
                    cause.getClass().getSimpleName(),status.find()?status.group():"unknown");
            }
        }
        return merge(base,description,requirements,skills);
    }

    Result merge(KeywordClassifier.Description base,String text,List<String> requirements,GroqGateway.Skills ai) {
        var terms=new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
        terms.addAll(base.terms());
        var preferred=new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
        var core=new StringBuilder();
        var bonus=new StringBuilder();
        boolean optional=false;
        for (String raw:text.split("\\R")) {
            String line=raw.replaceAll("^[#*\\s]+|\\*\\*","").replaceFirst("^\\d+[.)]\\s*","").strip();
            boolean heading=OPTIONAL.matcher(line).find();
            if (heading) optional=true;
            else if (END.matcher(line).find() || raw.startsWith("#")) optional=false;
            (optional || line.matches("(?i).*(?:is a plus|nice.to.have|is preferred|is optional).*") ? bonus : core)
                .append(line).append('\n');
        }
        if (ai!=null) {
            var candidates=new ArrayList<>(ai.preferred());
            candidates.addAll(ai.required());
            for (var raw:candidates) {
                if (raw==null) continue;
                String value=raw.strip().replaceAll("\\s+"," ");
                if (!TERM.matcher(value).matches() || value.split(" ").length>5
                    || value.chars().noneMatch(Character::isLetter) || !classifier.literal(value,text)) continue;
                String normalized=value.replaceFirst("(?i)^(?:basic|advanced|core) +","")
                    .replaceFirst("(?i) +(?:fundamentals|basics|concepts|knowledge|experience|features)$","")
                    .replaceFirst("(?i)^Java +[0-9]+\\+?$","Java");
                String canonical=base.terms().stream().filter(t->classifier.matches(t,value,text)
                        || classifier.matches(t,normalized,text))
                    .findFirst().orElse(value);
                terms.add(canonical);
                if (ai.preferred().contains(raw)) preferred.add(canonical);
            }
        }
        for (String t:terms) {
            if (classifier.mentions(t,bonus.toString(),text)) preferred.add(t);
            if (classifier.mentions(t,core.toString(),text) && classifier.mentions(t,bonus.toString(),text))
                preferred.remove(t);
            if (requirements.stream().anyMatch(r->classifier.mentions(t,r,text))) preferred.remove(t);
        }
        return new Result(new KeywordClassifier.Description(base.hash(),List.copyOf(terms)),preferred,ai!=null);
    }
}
