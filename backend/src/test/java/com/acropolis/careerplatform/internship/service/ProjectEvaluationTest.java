package com.acropolis.careerplatform.internship.service;

import com.acropolis.careerplatform.profile.dto.ProfileDtos.ProjectResponse;
import com.fasterxml.jackson.databind.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ProjectEvaluationTest {
    @Test void resumeAndSavedProjectsMergeWithoutReadingEducation(){
        var rows=ProjectEvaluation.projects(List.of(new ProjectResponse(1L,"Planner","Built a tool","")),
            "Technical Skills:\nDocker\nMinor Project:\nTitle: Planner - Technology (Java)\nDescription: Developed REST APIs\nTitle: Store - Technology (SQL)\nDeployed to AWS\nCertifications:\nKubernetes");
        assertEquals(2,rows.size());
        assertTrue(rows.get(0).description().contains("Built a tool"));
        assertTrue(rows.get(0).description().contains("Java"));
        assertFalse(rows.get(1).description().contains("Kubernetes"));
        assertFalse(ProjectEvaluation.signals("Java SQL Docker").contains("Implementation"));
    }

    @Test void repositoryBoundariesAndSampling() throws Exception {
        for(String url:List.of("http://localhost/x","https://github.com.evil.test/a/b","https://github.com/a/..","https://github.com/a/b/issues","https://github.com/a"))
            assertEquals("",PublicRepository.slug(url));
        var mapper=new ObjectMapper();
        var repo=new PublicRepository(mapper){
            @Override JsonNode read(String path) {
                assertTrue(path.startsWith("demo/tool/git/"));
                var data=mapper.createObjectNode();
                if(path.contains("trees/")){
                    var files=data.putArray("tree");
                    for(var name:List.of("src/App.java","src/test/AppTest.java","pom.xml"))
                        files.addObject().put("type","blob").put("path",name).put("sha","a".repeat(40)).put("size",500);
                }else{
                    data.put("encoding","base64").put("content",Base64.getEncoder().encodeToString("class App {\nvoid run(){\nreturn;\n}\n}".getBytes()));
                }
                return data;
            }
        };
        var scan=repo.inspect("https://github.com/demo/tool.git");
        assertEquals(3,scan.signals().size());
        assertTrue(scan.sample().contains("class App"));
    }
    @Test
    @org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable(named="LIVE_PUBLIC_REPOSITORY",matches="true")
    void livePublicSample(){
        var scan=new PublicRepository(new ObjectMapper()).inspect("https://github.com/spring-projects/spring-petclinic");
        assertTrue(scan.signals().contains("Source sample"),scan.status());
        assertTrue(scan.signals().contains("Build or CI configuration"));
        assertTrue(scan.signals().contains("Test files"));
    }

    @Test void redactsContactDetails(){
        var filtered=ProjectEvaluation.redact("Demo User 1234567890 demo@example.org https://example.org Built a service","Demo User");
        assertEquals("Built a service",filtered);
    }
}
