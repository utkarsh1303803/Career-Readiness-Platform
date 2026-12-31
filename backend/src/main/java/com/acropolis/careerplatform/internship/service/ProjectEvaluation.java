package com.acropolis.careerplatform.internship.service;

import com.acropolis.careerplatform.internship.dto.HiringDtos.*;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.ProjectResponse;
import com.acropolis.careerplatform.resumetailor.service.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import java.util.regex.Pattern;
import java.time.Instant;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
public class ProjectEvaluation {
    private final HiringService hiring;
    private final PublicRepository github;
    private final KeywordClassifier classifier;
    private final GroqGateway groq;
    private final JdbcTemplate db;
    private final ObjectMapper mapper;
    public ProjectEvaluation(HiringService hiring,PublicRepository github,KeywordClassifier classifier,
            GroqGateway groq,JdbcTemplate db,ObjectMapper mapper){
        this.hiring=hiring; this.github=github; this.classifier=classifier;
        this.groq=groq; this.db=db; this.mapper=mapper;
    }

    private static final Pattern LINK=Pattern.compile("(?i)https://(?:www\\.)?github\\.com/[a-z0-9-]+/[a-z0-9_.-]+");
    private static final Pattern TITLE=Pattern.compile("(?i)^(?:title|project(?:\\s+\\d+)?)\\s*[:\u2013-]\\s*(.+)");
    private static String key(String s){return s.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}]","");}
    private static void merge(Map<String,ProjectResponse> out,String title,String text,String url) {
        String k=key(title);
        if(k.isBlank() || out.size()>=12 && !out.containsKey(k)) return;
        var previous=out.get(k);
        if(previous!=null){
            text=Objects.toString(previous.description(),"")+" "+text;
            if(!PublicRepository.slug(previous.link()).isEmpty()) url=previous.link();
        }
        out.put(k,new ProjectResponse(null,title,text.substring(0,Math.min(text.length(),3000)),url));
    }

    static List<ProjectResponse> projects(List<ProjectResponse> saved,String resume){
        var out=new LinkedHashMap<String,ProjectResponse>();
        saved.forEach(p->merge(out,p.title(),Objects.toString(p.description(),""),p.link()));
        String title="",link="";
        var body=new StringBuilder();
        boolean active=false;
        for(String raw:resume.split("\\R")){
            String line=raw.strip();
            if(line.isBlank()) continue;
            if(line.matches("(?i)(?:(?:minor|major|academic|personal|selected|technical) )?projects?\\s*:?")){
                if(!title.isEmpty()) merge(out,title,body.toString(),link);
                title="";link="";body.setLength(0);active=true;continue;
            }
            var m=TITLE.matcher(line);
            boolean named=m.matches() && (active||line.toLowerCase(Locale.ROOT).startsWith("project"));
            if(!active&&!named) continue;
            boolean end=line.matches("(?i)(?:education|achievements|certifications?|skills|technical skills|experience|interests|languages|awards|declaration|work experience)\\s*:?.{0,2}");
            if(named||end){
                if(!title.isEmpty()) merge(out,title,body.toString(),link);
                title="";link="";body.setLength(0);active=!end;
                if(end)continue;
            }
            if(title.isEmpty()){
                title=(named?m.group(1):line).split("(?i)\\s+[-\u2013\u2014]\\s*technology|\\s*\\|",2)[0].strip();
                if(title.length()>140)title=title.substring(0,140);
            }
            var url=LINK.matcher(line);
            if(url.find())link=url.group().replaceFirst("\\.$","");
            if(body.length()<3000)body.append(line).append(' ');
        }
        if(!title.isEmpty())merge(out,title,body.toString(),link);
        return List.copyOf(out.values());
    }

    private static final Map<String,String> RUBRIC=Map.of(
        "Implementation","implement(ed|ing)?|developed|built|created|integrated|designed|optimized|deployed|function|class|def|export",
        "Architecture","microservices?|restful|apis?|mvc|event.driven|queues?|kafka|graphql|controllers?",
        "Data management","database|transactions?|indexing|cache|caching|redis|postgresql|mysql|sql|mongodb|repository",
        "Testing","unit tests?|integration tests?|junit|pytest|jest|mockito|playwright|assertions?",
        "Deployment","deployed|docker|ci/cd|kubernetes|hosting|pipeline|terraform|containerized");
    static Set<String> signals(String text){
        var hits=new TreeSet<String>();
        RUBRIC.forEach((name,regex)->{
            if(Pattern.compile("(?i)\\b(?:"+regex+")\\b").matcher(text).find())hits.add(name);
        });
        return hits;
    }
    static String redact(String text,String name){
        return text.replaceAll("(?i)"+Pattern.quote(name)," ")
            .replaceAll("(?i)https?://\\S+|\\S+@\\S+|www\\.\\S+|\\+?\\d[\\d ()-]{8,}\\d"," ")
            .replaceAll("\\s+"," ").strip();
    }
    private static double round(double n){return Math.round(n*10)/10.0;}
    private static Factor resize(Evidence base,String name,int max){
        var original=base.factors().stream().filter(f->f.name().equals(name)).findFirst().orElseThrow();
        return new Factor(name,max,round(original.points()*max/original.max()),original.matches());
    }

    public Evaluation evaluate(long owner,long id){
        var app=hiring.candidate(owner,id);
        if(app.match()==null||app.evidence()==null) throw new ResponseStatusException(CONFLICT);
        if(app.evaluation()!=null&&app.evaluation().at().isAfter(Instant.now().minusSeconds(60)))return app.evaluation();
        String text="";
        if(app.uploadedResumeName()!=null){
            var file=hiring.submittedResume(owner,id);
            try{text=Documents.jobText(file.filename(),file.data());}
            catch(ResponseStatusException unreadable){ /* Profile projects remain usable. */ }
        }
        var result=score(app,projects(app.projects(),text));
        try {
            int changed=db.update("update application set project_review=cast(? as jsonb) where id=? and status <> 'WITHDRAWN'",
                mapper.writeValueAsString(result),id);
            if(changed!=1)throw new ResponseStatusException(CONFLICT);
        }catch(com.fasterxml.jackson.core.JsonProcessingException e){throw new IllegalStateException();}
        return result;
    }

    Evaluation score(ApplicationResponse app,List<ProjectResponse> projects){
        var names=app.match().items().stream().map(i->i.skill()).collect(Collectors.toSet());
        var quality=new TreeSet<String>();
        var repos=new TreeSet<String>();
        var matched=new TreeSet<String>();
        var rows=new ArrayList<ProjectFinding>();
        var excerpts=new ArrayList<String>();
        int checked=0;
        for(var p:projects){
            boolean valid=!PublicRepository.slug(p.link()).isEmpty();
            var scan=valid && checked++>=3?new PublicRepository.Scan("Repository limit reached",List.of(),""):github.inspect(p.link());
            String description=redact(Objects.toString(p.description(),""),app.studentName());
            String content=description+"\n"+scan.sample();
            var indicators=signals(content);
            if(scan.signals().contains("Test files"))indicators.add("Testing");
            var tools=new TreeSet<>(classifier.extract(0,content,names).terms());
            tools.retainAll(names);
            boolean concrete=indicators.contains("Implementation")||scan.signals().contains("Source sample");
            if(concrete){
                quality.addAll(indicators);
                matched.addAll(tools);
            }
            repos.addAll(scan.signals());
            excerpts.add(description.substring(0,Math.min(650,description.length())));
            rows.add(new ProjectFinding(p.title(),List.copyOf(indicators),concrete?List.copyOf(tools):List.of(),
                scan.status(),scan.signals(),"",""));
        }
        boolean ai=false;
        if(groq.enabled()&&!rows.isEmpty()){
            try{
                var suggestions=groq.reviewProjects(excerpts,List.copyOf(names),rows.stream().map(ProjectFinding::repositorySignals).toList());
                for(var s:suggestions){
                    if(s.index()<0||s.index()>=rows.size()||s.excerpt()==null||s.excerpt().length()>160||
                        !excerpts.get(s.index()).contains(s.excerpt())||!Set.of("architecture","testing","deployment","data","implementation").contains(s.focus()))continue;
                    var row=rows.get(s.index());
                    rows.set(s.index(),new ProjectFinding(row.title(),row.signals(),row.skills(),row.repository(),
                        row.repositorySignals(),s.excerpt(),s.focus()));
                    ai=true;
                }
            }catch(RuntimeException unavailable){ /* Deterministic review stays available. */ }
        }
        var items=app.match().items();
        double total=items.stream().mapToInt(i->i.weight()).sum();
        double hits=items.stream().filter(i->matched.contains(i.skill())).mapToInt(i->i.weight()).sum();
        var factors=List.of(new Factor("Project technical quality",25,quality.size()*5,List.copyOf(quality)),
            new Factor("Project relevance",20,total==0?0:round(20*hits/total),List.copyOf(matched)),
            resize(app.evidence(),"Assessments",20),resize(app.evidence(),"Resume",15),
            new Factor("GitHub evidence",15,repos.size()*5,List.copyOf(repos)),resize(app.evidence(),"Certifications",5));
        var missing=names.stream().filter(t->!matched.contains(t)).sorted().toList();
        return new Evaluation(Instant.now(),round(factors.stream().mapToDouble(Factor::points).sum()),factors,rows,missing,ai);
    }
}
