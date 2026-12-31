import com.acropolis.careerplatform.assessment.service.*;

public class Lesson01 {
    public static void main(String[] args) {
        AssessmentScoringService scoring = new DefaultAssessmentScoringService();
        if (args.length == 0) {
            checkBoundaries(scoring);
            return;
        }
        for (String input : args) {
            try {
                double percent = Double.parseDouble(input);
                System.out.println(input + "% -> level " + scoring.levelFor(percent));
            } catch (IllegalArgumentException e) {
                System.err.println(input + " is invalid. Use a number from 0 to 100.");
                System.exit(1);
            }
        }
    }

    private static void checkBoundaries(AssessmentScoringService scoring) {
        double[] scores = {0, 39.99, 40, 59.99, 60, 74.99, 75, 89.99, 90, 100};
        int[] expected = {1, 1, 2, 2, 3, 3, 4, 4, 5, 5};
        for (int i = 0; i < scores.length; i++) {
            if (scoring.levelFor(scores[i]) != expected[i]) {
                throw new AssertionError("Wrong level for " + scores[i]);
            }
        }
        for (double invalid : new double[]{-1, 101, Double.NaN, Double.POSITIVE_INFINITY}) {
            try {
                scoring.levelFor(invalid);
                throw new AssertionError("Accepted " + invalid);
            } catch (IllegalArgumentException expectedError) {
                // Invalid percentages must be rejected.
            }
        }
        System.out.println("14 scoring checks passed.");
    }
}
