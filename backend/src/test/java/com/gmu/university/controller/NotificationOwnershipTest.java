package com.gmu.university.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NotificationOwnershipTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void notificationListIsScopedToAuthenticatedUser() throws Exception {
        String aliceToken = login("alice.johnson@gmu.edu", "student123");
        String sarahToken = login("dr.sarah.chen@gmu.edu", "faculty123");
        String adminToken = login("admin@gmu.edu", "admin123");
        String aliceTitle = "alice-" + UUID.randomUUID();
        String sarahTitle = "sarah-" + UUID.randomUUID();

        createNotification(aliceToken, aliceTitle);
        createNotification(sarahToken, sarahTitle);

        List<String> aliceTitles = listTitles(aliceToken, "/api/notifications");
        assertThat(aliceTitles).contains(aliceTitle).doesNotContain(sarahTitle);

        List<String> aliceMineTitles = listTitles(aliceToken, "/api/notifications/mine");
        assertThat(aliceMineTitles).contains(aliceTitle).doesNotContain(sarahTitle);

        List<String> sarahTitles = listTitles(sarahToken, "/api/notifications");
        assertThat(sarahTitles).contains(sarahTitle).doesNotContain(aliceTitle);

        List<String> adminTitles = listTitles(adminToken, "/api/notifications");
        assertThat(adminTitles).doesNotContain(aliceTitle, sarahTitle);
    }

    @Test
    void foreignNotificationCannotBeReadUpdatedOrDeleted() throws Exception {
        String aliceToken = login("alice.johnson@gmu.edu", "student123");
        String sarahToken = login("dr.sarah.chen@gmu.edu", "faculty123");
        String adminToken = login("admin@gmu.edu", "admin123");
        String aliceTitle = "alice-" + UUID.randomUUID();
        Long notificationId = createNotification(aliceToken, aliceTitle);

        mockMvc.perform(get("/api/notifications/" + notificationId)
                        .header("Authorization", "Bearer " + sarahToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/notifications/" + notificationId)
                        .header("Authorization", "Bearer " + sarahToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(notificationBody("hijacked", "Modified by another user", true)))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/notifications/" + notificationId)
                        .header("Authorization", "Bearer " + sarahToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/notifications/" + notificationId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/notifications/" + notificationId)
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value(aliceTitle));

        mockMvc.perform(put("/api/notifications/" + notificationId)
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(notificationBody("updated", "Updated by owner", true)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("updated"));

        mockMvc.perform(delete("/api/notifications/" + notificationId)
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/notifications/" + notificationId)
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isNotFound());
    }

    private Long createNotification(String token, String title) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/notifications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(notificationBody(title, "Notification message", false)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value(title))
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.data.id");
        return id.longValue();
    }

    private List<String> listTitles(String token, String path) throws Exception {
        MvcResult result = mockMvc.perform(get(path)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data[*].title");
    }

    private String notificationBody(String title, String message, boolean read) throws Exception {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("title", title);
        payload.put("message", message);
        payload.put("type", "SYSTEM");
        payload.put("linkUrl", "/notifications");
        payload.put("read", read);
        return objectMapper.writeValueAsString(payload);
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.token");
    }
}
