package com.acropolis.careerplatform;

import com.acropolis.careerplatform.assessment.service.DefaultAssessmentScoringService;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class RulesTest {
    @Test void scoreBoundaries() {
        var scoring=new DefaultAssessmentScoringService();
        double[] cuts={40,60,75,90};
        for (int i=0;i<cuts.length;i++) {
            assertEquals(i+1,scoring.levelFor(cuts[i]-.01));
            assertEquals(i+2,scoring.levelFor(cuts[i]));
        }
        assertThrows(IllegalArgumentException.class,()->scoring.levelFor(Double.NaN));
    }
}
