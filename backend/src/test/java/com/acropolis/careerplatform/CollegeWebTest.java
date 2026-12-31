package com.acropolis.careerplatform;

import com.acropolis.careerplatform.analytics.controller.CollegeController;
import com.acropolis.careerplatform.analytics.service.CollegeService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(CollegeController.class)
class CollegeWebTest {
    @Autowired MockMvc mvc;
    @MockitoBean CollegeService college;

    @Test void unauthenticatedRosterIsPrivate() throws Exception {
        mvc.perform(get("/api/v1/college/students").accept("application/json")).andExpect(status().isUnauthorized());
        verifyNoInteractions(college);
    }
}
