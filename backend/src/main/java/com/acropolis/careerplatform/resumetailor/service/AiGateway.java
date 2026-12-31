package com.acropolis.careerplatform.resumetailor.service;

import java.util.List;

public interface AiGateway {
    record Option(int id, String section, int paragraphId, String keyword, List<String> existingSkills) {}
    record Selection(List<Integer> choices) {}
    boolean enabled();
    Selection select(List<Option> options);
}
