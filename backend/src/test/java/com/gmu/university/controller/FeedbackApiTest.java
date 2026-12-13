package com.gmu.university.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gmu.university.entity.Feedback;
import com.gmu.university.repository.FeedbackRepository;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FeedbackApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private FeedbackRepository feedbackRepository;

    @BeforeEach
    void resetFeedback() {
        feedbackRepository.deleteAll();
    }

    @Test
    void studentCanSubmitAnonymousFeedbackAndAdminCannotSeeIdentity() throws Exception {
        String studentToken = login("alice.johnson@gmu.edu", "student123");
        String adminToken = login("admin@gmu.edu", "admin123");

        mockMvc.perform(post("/api/feedback")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "category", " Academics ",
                                "subject", "Library hours",
                                "message", "Please extend evening library hours.",
                                "rating", 4,
                                "anonymous", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.anonymous").value(true))
                .andExpect(jsonPath("$.data.status").value("OPEN"));

        mockMvc.perform(get("/api/admin/feedback")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].anonymous").value(true))
                .andExpect(jsonPath("$.data[0].submitterName").value("Anonymous"));
    }

    @Test
    void studentCannotAccessAdminFeedback() throws Exception {
        String token = login("alice.johnson@gmu.edu", "student123");
        mockMvc.perform(get("/api/admin/feedback")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanRespondToFeedback() throws Exception {
        String adminToken = login("admin@gmu.edu", "admin123");
        Feedback feedback = new Feedback();
        feedback.setCategory("Facilities");
        feedback.setSubject("Wi-Fi");
        feedback.setMessage("Wi-Fi is slow in the library.");
        feedback.setRating(3);
        feedback.setStatus("OPEN");
        Long id = feedbackRepository.save(feedback).getId();

        mockMvc.perform(put("/api/admin/feedback/" + id)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "IN_REVIEW",
                                "response", "Network team notified."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_REVIEW"))
                .andExpect(jsonPath("$.data.response").value("Network team notified."));
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.token");
    }
}
