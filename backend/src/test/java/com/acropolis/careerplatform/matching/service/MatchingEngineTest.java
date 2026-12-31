package com.acropolis.careerplatform.matching.service;

import com.acropolis.careerplatform.matching.dto.MatchDtos.*;
import com.acropolis.careerplatform.matching.service.MatchingProperties.*;
import com.acropolis.careerplatform.profile.dto.ProfileDtos.StudentSkillResponse;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class MatchingEngineTest {
    private final MatchingEngine engine = new MatchingEngineImpl(new MatchingProperties(
        new Weight(3,1),new Evidence(1,.7,.4),new Bands(75,50)));
    private final Requirement java = new Requirement(1L,"Java",Kind.REQUIRED,4);
    private final Requirement sql = new Requirement(2L,"SQL",Kind.PREFERRED,3);

    private StudentSkillResponse skill(long id,int level,String evidence) {
        return new StudentSkillResponse(id,id,level,evidence,null,null);
    }

    @Test void boundariesAndCap() {
        assertEquals("MODERATE",engine.score(List.of(java),List.of(skill(1,2,"ASSESSED"))).band());
        assertEquals("STRONG",engine.score(List.of(java),List.of(skill(1,3,"ASSESSED"))).band());
        assertEquals(100,engine.score(List.of(sql),List.of(skill(2,5,"ASSESSED"))).score());
    }

    @Test void evidenceAndMissingSkills() {
        var result = engine.score(List.of(java,sql),List.of(skill(1,4,"SELF_DECLARED"),skill(2,3,"DEMONSTRATED")));
        assertEquals(47.5,result.score());
        assertEquals("DEVELOPING",result.band());
        assertEquals("UNVERIFIED",result.items().get(0).status());
        var partial = engine.score(List.of(java,sql),List.of(skill(1,5,"ASSESSED")));
        assertEquals(75,partial.score());
        assertEquals("MISSING",partial.items().get(1).status());
        assertEquals(0,engine.score(List.of(java),List.of()).score());
        assertEquals(0,engine.score(List.of(),List.of()).score());
    }
}

