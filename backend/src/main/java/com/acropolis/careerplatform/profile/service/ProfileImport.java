package com.acropolis.careerplatform.profile.service;

import com.acropolis.careerplatform.profile.dto.ProfileDtos.*;
import com.acropolis.careerplatform.profile.entity.StudentProfile;
import com.acropolis.careerplatform.profile.repository.*;
import com.acropolis.careerplatform.resumetailor.service.*;
import com.acropolis.careerplatform.resumetailor.service.GroqGateway.*;
import com.acropolis.careerplatform.skill.repository.SkillRepository;
import com.github.benmanes.caffeine.cache.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
public class ProfileImport {
    public record Skill(long skillId,String name) {}
    public record Preview(UUID revision,boolean ai,ProfileDraft draft,List<Skill> skills,List<String> unlisted) {}
    public record Selection(@NotNull UUID revision,@Size(max=150) String institution,@Size(max=100) String degree,
            @Min(1950) @Max(2150) Integer graduationYear,
            @NotNull @Size(max=100) List<@NotNull @Valid StudentSkillRequest> skills,
            @NotNull @Size(max=20) List<@NotNull @Valid ProjectRequest> projects,
            @NotNull @Size(max=20) List<@NotNull @Valid CertificationRequest> certifications) {}
    private final ProfileService profiles;
    private final StudentProfileRepository students;
    private final ResumeFileRepository files;
    private final SkillRepository skills;
    private final KeywordClassifier classifier;
    private final GroqGateway groq;
    private final Cache<UUID,ProfileDraft> cache=Caffeine.newBuilder().maximumSize(100)
        .expireAfterWrite(java.time.Duration.ofMinutes(10)).build();

    public ProfileImport(ProfileService profiles,StudentProfileRepository students,ResumeFileRepository files,
            SkillRepository skills,KeywordClassifier classifier,GroqGateway groq) {
        this.profiles=profiles;
        this.students=students;
        this.files=files;
        this.skills=skills;
        this.classifier=classifier;
        this.groq=groq;
    }

    static String clean(String text,String name) {
        return text.replaceAll("(?i)"+Pattern.quote(name)," ")
            .replaceAll("(?i)\\S+@\\S+|https?://\\S+|www\\.\\S+|(?<![0-9-])(?:\\+?\\d[ ()-]*){9,14}\\d(?![0-9-])"," ")
            .replaceAll("(?im)^\\s*(?:phone|address|mobile|roll no|dob|date of birth|email)\\s*:.*$"," ").strip();
    }

    static String field(String text,String label) {
        var match=Pattern.compile("(?im)^\\h*(?:"+label+")\\h*:\\h*(.+)$").matcher(text);
        return match.find()?match.group(1).strip():"";
    }

    static ProfileDraft local(String text) {
        var projects=new ArrayList<Project>();
        var certs=new ArrayList<Certificate>();
        for (String line:text.split("\\R")) {
            var title=field(line,"project(?: title)?|title");
            if (!title.isBlank()) projects.add(new Project(title.split("(?i) [-\u2013] Technology|\\s*\\|",2)[0],""));
            var cert=field(line,"certificate|certification");
            if (!cert.isBlank()) {
                var parts=cert.split("\\s*\\|\\s*");
                if(parts.length>0) certs.add(new Certificate(parts[0],parts.length>1?parts[1]:"",parts.length>2?parts[2]:""));
            }
        }
        return new ProfileDraft(field(text,"institution|college|university"),field(text,"degree"),
            field(text,"graduation year|year of graduation"),projects,certs);
    }

    static String verified(String source,String value,int max) {
        if(value==null) return "";
        String v=value.strip().replaceAll("\\s+"," ");
        return v.length()<=max && source.contains(v)?v:"";
    }

    static ProfileDraft validate(String source,ProfileDraft input) {
        String text=source.replaceAll("\\s+"," ");
        var year=verified(text,input.graduationYear(),4);
        return new ProfileDraft(verified(text,input.institution(),150),verified(text,input.degree(),100),
            year.matches("(19[5-9]\\d|20\\d\\d|21[0-4]\\d|2150)")?year:"",
            input.projects().stream().limit(20).map(p->new Project(verified(text,p.title(),150),
                verified(text,p.description(),2000))).filter(p->!p.title().isEmpty()).distinct().toList(),
            input.certifications().stream().limit(20).map(c->new Certificate(verified(text,c.title(),150),
                verified(text,c.issuer(),150),verified(text,c.issuedOn(),30)))
                .filter(c->!c.title().isEmpty()).distinct().toList());
    }

    public Preview preview(long owner,UUID revision,boolean ai) {
        var file=files.findByStudentId(owner).filter(f->f.revision.equals(revision))
            .orElseThrow(()->new ResponseStatusException(CONFLICT));
        var profile=profiles.resume(owner);
        String text=clean(Documents.jobText(file.filename,file.contents),profile.name());
        var names=new TreeMap<String,Long>(String.CASE_INSENSITIVE_ORDER);
        skills.findAll().forEach(s->names.put(s.getName(),s.getId()));
        var detected=classifier.extract(-owner,text,names.keySet());
        var known=new ArrayList<Skill>();
        var unknown=new ArrayList<String>();
        var existing=profiles.skills(owner).stream().map(StudentSkillResponse::skillId).toList();
        for (String term:detected.terms()) {
            Long id=names.get(term);
            if(id==null) unknown.add(term);
            else if(!existing.contains(id)) known.add(new Skill(id,term));
        }
        ProfileDraft draft=null;
        if(ai && groq.enabled()) {
            try {
                draft=cache.get(revision,k->validate(text,groq.readProfile(text.substring(0,Math.min(text.length(),16000)))));
            } catch(RuntimeException unavailable) { /* Keep the local review available. */ }
        }
        boolean used=draft!=null;
        if(!used) draft=validate(text,local(text));
        var current=profile;
        draft=new ProfileDraft(blank(current.institution())?draft.institution():"",blank(current.degree())?draft.degree():"",
            current.graduationYear()==null?draft.graduationYear():"",
            draft.projects().stream().filter(p->current.projects().stream().noneMatch(x->same(x.title(),p.title()))).toList(),
            draft.certifications().stream().filter(c->current.certifications().stream().noneMatch(x->same(x.title(),c.title()))).toList());
        return new Preview(revision,used,draft,known,unknown);
    }

    private static boolean blank(String s) { return s==null || s.isBlank(); }
    private static boolean same(String a,String b) { return a.strip().equalsIgnoreCase(b.strip()); }

    @Transactional
    public int save(long owner,Selection data) {
        files.lockForImport(owner,data.revision()).orElseThrow(()->new ResponseStatusException(CONFLICT));
        var p=students.findByUserId(owner).orElseGet(StudentProfile::new);
        int count=0;
        if(blank(p.institution)&&!blank(data.institution())) {p.institution=data.institution().strip();count++;}
        if(blank(p.degree)&&!blank(data.degree())) {p.degree=data.degree().strip();count++;}
        if(p.graduationYear==null&&data.graduationYear()!=null) {p.graduationYear=data.graduationYear();count++;}
        if(count>0) {p.userId=owner;students.save(p);}
        var ids=new HashSet<Long>();
        profiles.skills(owner).forEach(s->ids.add(s.skillId()));
        for(var s:data.skills()) if(ids.add(s.skillId())) {profiles.saveStudentSkill(owner,null,s);count++;}
        var projects=new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
        profiles.projects(owner).forEach(x->projects.add(x.title().strip()));
        for(var item:data.projects()) if(projects.add(item.title().strip())) {profiles.saveProject(owner,null,item);count++;}
        var certs=new TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
        profiles.certifications(owner).forEach(x->certs.add(x.title().strip()));
        for(var item:data.certifications()) if(certs.add(item.title().strip())) {profiles.saveCertification(owner,null,item);count++;}
        return count;
    }
}
