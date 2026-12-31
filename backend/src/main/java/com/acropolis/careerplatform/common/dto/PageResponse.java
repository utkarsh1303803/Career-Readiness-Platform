package com.acropolis.careerplatform.common.dto;

import java.util.List;

public record PageResponse<T>(int page, int size, long totalElements, List<T> items) {}
