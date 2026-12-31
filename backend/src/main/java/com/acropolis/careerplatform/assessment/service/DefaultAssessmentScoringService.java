package com.acropolis.careerplatform.assessment.service;

public final class DefaultAssessmentScoringService implements AssessmentScoringService {
    @Override
    public int levelFor(double percentage) {
        if (!Double.isFinite(percentage) || percentage < 0 || percentage > 100) {
            throw new IllegalArgumentException("Enter a percentage from 0 to 100.");
        }
        // Compare the original percentage so 74.99 stays below the 75 cutoff.
        if (percentage < 40) return 1;
        if (percentage < 60) return 2;
        if (percentage < 75) return 3;
        if (percentage < 90) return 4;
        return 5;
    }
}
