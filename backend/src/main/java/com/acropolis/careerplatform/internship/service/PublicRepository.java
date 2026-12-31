package com.acropolis.careerplatform.internship.service;

import com.fasterxml.jackson.databind.*;
import com.github.benmanes.caffeine.cache.*;
import java.io.*;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

@Service
public class PublicRepository {
    record Scan(String status,List<String> signals,String sample) {}
    private static final Pattern LINK=Pattern.compile("(?i)^https://(?:www\\.)?github\\.com/([a-z0-9-]{1,39})/([a-z0-9_.-]{1,100})/?(?:[?#].*)?$");
    private static final Pattern SOURCE=Pattern.compile("(?i).+\\.(java|kt|ts|tsx|js|jsx|py|go|cs|cpp|rs|php|rb|swift|dart|scala|c)$");
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3))
        .followRedirects(HttpClient.Redirect.NEVER).build();
    private final Cache<String,Scan> cache=Caffeine.newBuilder().maximumSize(64)
        .expireAfterWrite(Duration.ofMinutes(10)).build();
    private final ObjectMapper mapper;
    public PublicRepository(ObjectMapper mapper){this.mapper=mapper;}

    static String slug(String link) {
        var m=LINK.matcher(Objects.toString(link,"").strip());
        if (!m.matches()) return "";
        var repo=m.group(2).replaceFirst("(?i)\\.git$","");
        return repo.matches("\\.*")?"":m.group(1)+"/"+repo;
    }

    JsonNode read(String path) throws IOException,InterruptedException {
        var req=HttpRequest.newBuilder(URI.create("https://api.github.com/repos/"+path))
            .timeout(Duration.ofSeconds(4)).header("User-Agent","Pathwise-Project-Review")
            .header("Accept","application/vnd.github+json").GET().build();
        var response=client.send(req,HttpResponse.BodyHandlers.ofInputStream());
        try(var input=response.body()){
            if(response.statusCode()!=200) throw new IOException();
            byte[] bytes=input.readNBytes(1500001);
            if(bytes.length>1500000) throw new IOException();
            return mapper.readTree(bytes);
        }
    }

    Scan inspect(String link) {
        String repo=slug(link);
        if(repo.isEmpty()) return new Scan("No public GitHub repository link",List.of(),"");
        var hit=cache.getIfPresent(repo);
        if(hit!=null) return hit;
        try {
            var tree=read(repo+"/git/trees/HEAD?recursive=1");
            var signals=new ArrayList<String>();
            String sha="";
            boolean tests=false,build=false;
            for(var file:tree.path("tree")){
                if(!file.path("type").asText().equals("blob")) continue;
                String path=file.path("path").asText();
                if(path.matches("(?i)(.*/)?(vendor|node_modules|dist|target|build|generated|\\.venv)/.*")) continue;
                if(path.matches("(?i)(.*/)?(pom.xml|package.json|build.gradle(.kts)?|requirements.txt|pyproject.toml|go.mod|Cargo.toml|Dockerfile|\\.github/workflows/.*ya?ml)")) build=true;
                if(!SOURCE.matcher(path).matches() || path.endsWith(".min.js")) continue;
                if(path.matches("(?i).*(/tests?/|^tests?/|test_|test\\.|spec\\.).*")) {tests=true;continue;}
                long size=file.path("size").asLong();
                if(sha.isEmpty() && size>=200 && size<60000) sha=file.path("sha").asText();
            }
            String sample="";
            if(sha.matches("[a-fA-F0-9]{40}")){
                var blob=read(repo+"/git/blobs/"+sha);
                if(blob.path("encoding").asText().equals("base64")){
                    sample=new String(Base64.getMimeDecoder().decode(blob.path("content").asText()),java.nio.charset.StandardCharsets.UTF_8);
                    if(sample.lines().filter(s->!s.isBlank()).count()>=5) signals.add("Source sample");
                }
            }
            if(tests) signals.add("Test files");
            if(build) signals.add("Build or CI configuration");
            var scan=new Scan(tree.path("truncated").asBoolean()?"Partial repository tree":"Public repository checked",signals,sample);
            cache.put(repo,scan);
            return scan;
        } catch(InterruptedException e){ Thread.currentThread().interrupt(); }
        catch(IOException|RuntimeException unavailable){ /* No private credentials or redirects. */ }
        return new Scan("GitHub unavailable, private or rate limited",List.of(),"");
    }
}
