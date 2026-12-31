package com.acropolis.careerplatform.assessment.service;

import com.acropolis.careerplatform.assessment.dto.QuizDtos.*;
import java.util.List;
import com.acropolis.careerplatform.assessment.entity.*;
import com.acropolis.careerplatform.assessment.repository.*;
import com.acropolis.careerplatform.profile.service.ProfileService;
import com.acropolis.careerplatform.skill.service.SkillService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
public class QuizServiceImpl implements QuizService {
    private final AssessmentRepository quizzes;
    private final AttemptRepository attempts;
    private final ProfileService profiles;
    private final SkillService skills;
    private final AssessmentScoringService scoring = new DefaultAssessmentScoringService();

    public QuizServiceImpl(AssessmentRepository quizzes, AttemptRepository attempts,
            ProfileService profiles, SkillService skills) {
        this.quizzes = quizzes;
        this.attempts = attempts;
        this.profiles = profiles;
        this.skills = skills;
    }

    @Transactional(readOnly=true)
    public List<QuizResponse> catalog(Long skillId) {
        return quizzes.findByActiveTrueOrderById().stream()
            .filter(q -> skillId == null || skillId.equals(q.skillId))
            .map(q -> new QuizResponse(q.getId(), q.skillId, q.title, q.durationMinutes, q.questions.size())).toList();
    }

    private AdminResponse full(Assessment q) {
        return new AdminResponse(q.getId(), new QuizRequest(q.skillId,q.title,q.durationMinutes,q.questions));
    }

    @Transactional(readOnly=true)
    public List<AdminResponse> manage() {
        return quizzes.findByActiveTrueOrderById().stream().map(this::full).toList();
    }

    private Assessment active(long id) {
        return quizzes.findByIdAndActiveTrue(id).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    public void archive(long id) { active(id).active = false; }

    public AdminResponse publish(Long previous, QuizRequest input) {
        if (!skills.exists(input.skillId()) || input.questions().stream().anyMatch(q ->
            q.correctIndex() >= q.options().size() || q.options().stream().distinct().count()!=q.options().size()))
            throw new ResponseStatusException(BAD_REQUEST);
        // Preserve the question set and key for every attempt already started.
        if (previous != null) archive(previous);
        var q = new Assessment();
        q.title = input.title();
        q.durationMinutes = input.durationMinutes();
        q.skillId = input.skillId();
        q.questions = input.questions();
        return full(quizzes.save(q));
    }

    private AttemptResponse result(Attempt a) {
        return new AttemptResponse(a.getId(), a.assessment.getId(), a.skillId, a.assessment.title,
            a.startedAt,a.deadline,a.submittedAt,a.score,a.levelAwarded);
    }

    private PlayerResponse player(Attempt a) {
        var prompts = a.assessment.questions.stream()
            .map(q -> new Prompt(q.text(),q.options(),q.level(),q.marks())).toList();
        return new PlayerResponse(result(a),prompts,a.answers,Instant.now());
    }

    public PlayerResponse start(long owner, long id) {
        var q = active(id);
        var open = attempts.findByUserIdAndSkillIdAndSubmittedAtIsNull(owner,q.skillId);
        if (open.isPresent()) {
            if (!open.get().assessment.getId().equals(id)) throw new ResponseStatusException(CONFLICT);
            return player(open.get());
        }
        var a = new Attempt();
        a.userId = owner;
        a.skillId = q.skillId;
        a.assessment = q;
        a.startedAt = Instant.now();
        a.deadline = a.startedAt.plusSeconds(q.durationMinutes * 60L);
        a.answers = new ArrayList<>(Collections.nCopies(q.questions.size(), -1));
        return player(attempts.save(a));
    }

    private Attempt owned(long owner,long id) {
        return attempts.findByIdAndUserId(id,owner).orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    public PlayerResponse resume(long owner, long id) { return player(owned(owner,id)); }

    public void answer(long owner,long id,AnswerRequest input) {
        var a = owned(owner,id);
        if (a.submittedAt != null || !Instant.now().isBefore(a.deadline)) throw new ResponseStatusException(CONFLICT);
        int i = input.question();
        if (i >= a.answers.size() || input.choice() >= a.assessment.questions.get(i).options().size())
            throw new ResponseStatusException(BAD_REQUEST);
        var updated = new ArrayList<>(a.answers);
        updated.set(i,input.choice());
        a.answers = updated;
    }

    public AttemptResponse submit(long owner,long id) {
        var a = owned(owner,id);
        if (a.submittedAt == null) grade(a);
        return result(a);
    }

    private void grade(Attempt a) {
        int earned = 0, total = 0;
        for (int i=0; i<a.answers.size(); i++) {
            Question q = a.assessment.questions.get(i);
            total += q.marks();
            if (q.correctIndex().equals(a.answers.get(i))) earned += q.marks();
        }
        a.score = 100.0 * earned / total;
        a.levelAwarded = scoring.levelFor(a.score);
        a.submittedAt = Instant.now();
        profiles.recordAssessment(a.userId,a.skillId,a.levelAwarded);
    }

    @Scheduled(fixedDelay=10000)
    public void expire() {
        for (Long id : attempts.expired()) attempts.findByIdAndSubmittedAtIsNull(id).ifPresent(this::grade);
    }

    @Transactional(readOnly=true)
    public List<AttemptResponse> history(long owner) {
        return attempts.findByUserIdOrderByIdDesc(owner).stream().map(this::result).toList();
    }
}
