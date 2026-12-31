package com.acropolis.careerplatform.profile.service;

import java.util.UUID;
import org.springframework.web.multipart.MultipartFile;

public interface ResumeService {
    record Info(String filename, int size, UUID revision) {}
    record Download(String filename, byte[] data) {}

    Info upload(long owner,MultipartFile file);
    Info current(long owner);
    Download download(long owner);
    void remove(long owner,UUID revision);
    String attach(long owner,UUID revision,long applicationId);
    Download submitted(long applicationId);
    void withdraw(long applicationId);
}
