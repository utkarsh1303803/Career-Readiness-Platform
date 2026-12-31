package com.acropolis.careerplatform.matching.service;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix="matching")
public record MatchingProperties(Weight weight,Evidence evidence,Bands bands) {
    public record Weight(int required,int preferred) {}
    public record Evidence(double assessed,double demonstrated,double selfDeclared) {}
    public record Bands(int strong,int moderate) {}
}
