package com.acropolis.careerplatform.internship.service;

import com.acropolis.careerplatform.internship.entity.Application;
import com.acropolis.careerplatform.matching.dto.MatchDtos.*;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.*;
import com.acropolis.careerplatform.resumetailor.service.KeywordClassifier;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class CandidateEvidenceTest {
    private final CandidateEvidence scoring=new CandidateEvidence(new KeywordClassifier(),null,null,null);
    private final CandidateEvidence.Context job=new CandidateEvidence.Context(Set.of("Java","SQL"), Map.of());

    private Application application(String type,double coverage) {
        var a=new Application();
        var item=new Item(1L,"Java",Kind.REQUIRED,4,4,type,"","",3,1,coverage);
        a.explanation=new MatchResponse(coverage*100,"",List.of(item));
        return a;
    }

    @Test void allFiveContributionsAndNoDuplicateCredit() {
        var a=application("ASSESSED",1);
        var work=List.of(new ProjectResponse(1L,"Java app","Java SQL Java",null));
        var certs=List.of(new CertificationResponse(1L,"Core Java","Campus",null,null));
        a.resumeSnapshot=new ResumeResponse(null,null,null,null,null,null,null,null,null,null,null,
            List.of(),work,certs);
        var score=scoring.evaluate(a,job,work,certs,false);
        assertEquals(100,score.total());
        assertEquals(List.of(25d,30d,25d,10d,10d),score.factors().stream().map(f->f.points()).toList());
        assertEquals(List.of("Java","SQL"),score.factors().get(2).matches());
    }

    @Test void declarationsDoNotCountAsTestsAndJavaScriptDoesNotMatchJava() {
        var a=application("SELF_DECLARED",0.4);
        var work=List.of(new ProjectResponse(1L,"JavaScript project","",null));
        var score=scoring.evaluate(a,job,work,List.of(),true);
        assertEquals(4,score.total());
        assertEquals("Not attached",score.resumeState());
        assertTrue(score.legacy());
        assertEquals(0,score.factors().get(0).points());
    }
}
