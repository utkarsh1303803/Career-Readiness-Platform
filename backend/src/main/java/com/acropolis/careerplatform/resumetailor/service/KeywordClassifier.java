package com.acropolis.careerplatform.resumetailor.service;

import com.acropolis.careerplatform.resumetailor.dto.Analysis.*;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.ResumeResponse;
import com.github.benmanes.caffeine.cache.*;
import java.util.*;
import java.util.regex.Pattern;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import org.springframework.stereotype.Component;

@Component
public class KeywordClassifier {
    public record Description(String hash, List<String> terms) {}
    private record Key(long job, String hash, String taxonomy) {}
    private final Cache<Key, Description> cache = Caffeine.newBuilder().maximumSize(500).build();

    private static final Map<String,List<String>> ALIASES;
    private static final Map<String,List<String>> BASE = Map.of(
        "JWT",List.of("JSON Web Token","JSON Web Tokens","JWTs","JWT Authentication"),
        "REST APIs",List.of("REST API","RESTful API","RESTful APIs"),
        "OOP",List.of("OOPs","Object-Oriented Programming","Object Oriented Programming"),
        "PostgreSQL",List.of("Postgres"),
        "Spring Data JPA",List.of(),
        "Spring Security",List.of(),
        "JDBC",List.of("Java Database Connectivity"),
        "Spring Framework",List.of());

    static {
        var aliases = new TreeMap<String,List<String>>(String.CASE_INSENSITIVE_ORDER);
        aliases.putAll(BASE);
        aliases.put("Java",List.of("Core Java"));
        aliases.put("Kubernetes",List.of("K8s"));
        aliases.put("Elasticsearch",List.of("Elastic Search"));
        aliases.put("Apache Spark",List.of("Spark"));
        aliases.put("Kafka",List.of("Apache Kafka"));
        aliases.put("RabbitMQ",List.of("Rabbit MQ"));
        aliases.put("Spring Cloud",List.of());
        aliases.put("Eureka",List.of("Netflix Eureka"));
        aliases.put("OpenFeign",List.of("Open Feign"));
        aliases.put("API Gateway",List.of("API Gateways"));
        aliases.put("Spring MVC",List.of("Spring Web MVC"));
        aliases.put("GitHub",List.of("Git Hub"));
        aliases.put("System Design",List.of("Systems Design"));
        aliases.put("Cloud Deployment",List.of());
        aliases.put("Dependency Injection",List.of());
        aliases.put("Exception Handling",List.of());
        aliases.put("Multithreading",List.of("Multi-threading"));
        aliases.put("Lambda Expressions",List.of("Lambda Expression"));
        aliases.put("Functional Interfaces",List.of("Functional Interface"));
        aliases.put("Containerization",List.of("Containerisation"));
        aliases.put("Maven",List.of("Apache Maven"));
        aliases.put("Swagger",List.of("OpenAPI","Open API"));
        aliases.put("IntelliJ IDEA",List.of("IntelliJ"));
        aliases.put("Eclipse",List.of());
        aliases.put("Database Transactions",List.of());
        aliases.put("Entity Relationships",List.of());
        aliases.put("SQL Joins",List.of("SQL Queries and Joins"));
        aliases.put("JSON",List.of());
        aliases.put("HTTP Methods",List.of());
        aliases.put("API Validation",List.of());
        aliases.put("CRUD",List.of("CRUD operations"));
        aliases.put("Debugging",List.of());
        aliases.put("CI/CD",List.of("CI / CD","CI-CD"));
        aliases.put("Microservices",List.of("Microservice","Micro-services"));
        aliases.put("Redis",List.of());
        aliases.put("Docker",List.of());
        aliases.put("AWS",List.of("Amazon Web Services"));
        aliases.put("Java Collections",List.of("Collections Framework","Java Collections Framework"));
        aliases.put("Java Streams",List.of("Stream API","Streams API"));
        aliases.put("DSA",List.of("Data Structures & Algorithms"));
        ALIASES = Collections.unmodifiableMap(aliases);
    }
    private static final Pattern JAVA_CONTEXT = Pattern.compile("(?i)\\b(?:java|jdk|jvm|spring boot|spring mvc)\\b");

    static String hash(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private Pattern pattern(String term,String text) {
        var variants = new ArrayList<>(ALIASES.getOrDefault(term,List.of()));
        variants.add(term);
        if (JAVA_CONTEXT.matcher(text).find()) {
            if (term.equals("Java Streams")) variants.add("Streams");
            if (term.equals("Java Collections")) variants.add("Collections");
        }
        String regex = String.join("|", variants.stream().map(Pattern::quote).toList());
        return boundary(regex);
    }

    private Pattern boundary(String regex) {
        return Pattern.compile("(?<![\\p{L}\\p{N}_+#])(?:"+regex+")(?![\\p{L}\\p{N}_+#])",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    }

    private boolean contains(Pattern p, String text) {
        return text!=null && p.matcher(text.replaceAll("(?U)\\s+"," ")).find();
    }

    boolean matches(String term,String value,String context) {
        return pattern(term,context).matcher(value).matches();
    }

    boolean mentions(String term,String value,String context) {
        return contains(pattern(term,context),value);
    }

    boolean literal(String term,String text) {
        return contains(boundary(Pattern.quote(term)),text);
    }

    public Description extract(long job, String text, Set<String> names) {
        var terms = new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
        terms.addAll(ALIASES.keySet());
        terms.addAll(names);
        ALIASES.values().forEach(list -> list.forEach(terms::remove));
        var key = new Key(job,hash(text),hash(String.join("\n",terms)));
        return cache.get(key,k -> new Description(k.hash(),terms.stream()
            .filter(t -> !t.isBlank() && contains(pattern(t,text),text)).toList()));
    }

    public List<Keyword> classify(Description jd, Map<String,Long> catalog, Documents.Resume resume, ResumeResponse profile) {
        return jd.terms().stream().map(term -> {
            Pattern p = pattern(term,"");
            Set<String> sources = new TreeSet<>();
            Set<String> projects = new TreeSet<>();
            for (var skill : profile.skills()) {
                if (p.matcher(skill.name()).matches()) sources.add(skill.evidenceType());
            }
            for (var cert : profile.certifications()) {
                if (contains(p,cert.title())) sources.add("CERTIFICATION");
            }
            for (var project : profile.projects()) {
                if (contains(p,project.description())) {
                    sources.add("PROJECT");
                    projects.add(project.title());
                }
            }
            for (var span : resume.spans()) {
                if (span.project()!=null && contains(p,span.text())) projects.add(span.project());
            }
            Group group = contains(pattern(term,resume.text()),resume.text()) ? Group.PRESENT :
                sources.isEmpty() ? Group.UNSUPPORTED : Group.SUPPORTED;
            Long id = catalog.get(term);
            if (id==null) id = catalog.entrySet().stream().filter(e -> p.matcher(e.getKey()).matches())
                .map(Map.Entry::getValue).findFirst().orElse(null);
            return new Keyword(term,id,group,Set.copyOf(sources),Set.copyOf(projects));
        }).toList();
    }
}
