package com.acropolis.careerplatform.assessment.service;

import com.acropolis.careerplatform.assessment.dto.QuizDtos.*;
import java.util.List;

public interface QuizService {
    List<QuizResponse> catalog(Long skillId);
    List<AdminResponse> manage();
    AdminResponse publish(Long previous, QuizRequest input);
    void archive(long id);
    PlayerResponse start(long owner, long id);
    PlayerResponse resume(long owner, long id);
    void answer(long owner, long id, AnswerRequest input);
    AttemptResponse submit(long owner, long id);
    List<AttemptResponse> history(long owner);
    void expire();
}
