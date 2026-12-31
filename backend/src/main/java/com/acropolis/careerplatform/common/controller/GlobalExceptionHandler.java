package com.acropolis.careerplatform.common.controller;

import java.util.*;
import java.time.Instant;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

@RestControllerAdvice
public class GlobalExceptionHandler {
    public record ApiError(Instant timestamp,int status,String code,String message,Map<String,String> fieldErrors) {}
    private ResponseEntity<ApiError> error(HttpStatus status,String message,Map<String,String> fields) {
        return ResponseEntity.status(status).body(new ApiError(Instant.now(),status.value(),status.name(),message,fields));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> conflict() {
        return error(HttpStatus.CONFLICT,"A duplicate or referenced record prevents this change.",Map.of());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> invalid(MethodArgumentNotValidException e) {
        Map<String,String> fields = new TreeMap<>();
        e.getFieldErrors().forEach(f -> fields.put(f.getField(),f.getDefaultMessage()));
        return error(HttpStatus.BAD_REQUEST,"Check the submitted fields.",fields);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiError> status(ResponseStatusException e) {
        HttpStatus status=HttpStatus.valueOf(e.getStatusCode().value());
        return error(status,status.getReasonPhrase(),Map.of());
    }
}
