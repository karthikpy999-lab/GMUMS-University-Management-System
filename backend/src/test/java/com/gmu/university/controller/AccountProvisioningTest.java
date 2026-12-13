package com.gmu.university.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import com.gmu.university.entity.Student;
import com.gmu.university.entity.User;
import com.gmu.university.repository.StudentRepository;
import com.gmu.university.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AccountProvisioningTest {

    private static final String INITIAL_PASSWORD = "Secret123";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void adminCreatesStudentWithWorkingLoginAndNoPasswordLeak() throws Exception {
        String adminToken = login("admin@gmu.edu", "admin123");
        Long departmentId = createDepartment(adminToken);
        String usn = unique("USN");
        String email = unique("student") + "@gmu.edu";

        MvcResult result = mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody(departmentId, usn, email, INITIAL_PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.usn").value(usn))
                .andExpect(jsonPath("$.data.password").doesNotExist())
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.data.initialPassword").doesNotExist())
                .andReturn();

        String responseBody = result.getResponse().getContentAsString();
        assertThat(responseBody).doesNotContain(INITIAL_PASSWORD);
        assertThat(responseBody).doesNotContain("$2a$", "$2b$", "$2y$");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", INITIAL_PASSWORD
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.role").value("student"));

        User user = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(user.getPasswordHash()).startsWith("$2");
        assertThat(user.getPasswordHash()).isNotEqualTo(INITIAL_PASSWORD);
        assertThat(passwordEncoder.matches(INITIAL_PASSWORD, user.getPasswordHash())).isTrue();

        Student student = studentRepository.findByUsn(usn).orElseThrow();
        assertThat(student.getUser()).isNotNull();
        assertThat(student.getUser().getId()).isEqualTo(user.getId());
        assertThat(student.getEmail()).isEqualTo(email);
    }

    @Test
    void adminCreatesFacultyWithWorkingLogin() throws Exception {
        String adminToken = login("admin@gmu.edu", "admin123");
        Long departmentId = createDepartment(adminToken);
        String employeeId = unique("EMP");
        String email = unique("faculty") + "@gmu.edu";

        mockMvc.perform(post("/api/faculty")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(facultyBody(departmentId, employeeId, email, INITIAL_PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employeeId").value(employeeId))
                .andExpect(jsonPath("$.data.password").doesNotExist())
                .andExpect(jsonPath("$.data.initialPassword").doesNotExist());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", INITIAL_PASSWORD
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.role").value("faculty"));

        User user = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        assertThat(passwordEncoder.matches(INITIAL_PASSWORD, user.getPasswordHash())).isTrue();
    }

    @Test
    void duplicateStudentEmailOrUsnIsRejected() throws Exception {
        String adminToken = login("admin@gmu.edu", "admin123");
        Long departmentId = createDepartment(adminToken);
        String usn = unique("USN");
        String email = unique("student") + "@gmu.edu";

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody(departmentId, usn, email, INITIAL_PASSWORD)))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody(departmentId, unique("USN"), email, INITIAL_PASSWORD)))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody(departmentId, usn, unique("other") + "@gmu.edu", INITIAL_PASSWORD)))
                .andExpect(status().isConflict());
    }

    @Test
    void missingOrWeakInitialPasswordIsRejected() throws Exception {
        String adminToken = login("admin@gmu.edu", "admin123");
        Long departmentId = createDepartment(adminToken);

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody(departmentId, unique("USN"), unique("student") + "@gmu.edu", null)))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody(departmentId, unique("USN"), unique("student") + "@gmu.edu", "password")))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/students")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentBody(departmentId, unique("USN"), unique("student") + "@gmu.edu", "Ab1")))
                .andExpect(status().isBadRequest());
    }

    private Long createDepartment(String adminToken) throws Exception {
        String suffix = unique("DEP");
        MvcResult result = mockMvc.perform(post("/api/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Department " + suffix,
                                "code", suffix,
                                "head", "Test Head",
                                "description", "Provisioning test department"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Number id = JsonPath.read(result.getResponse().getContentAsString(), "$.data.id");
        return id.longValue();
    }

    private String studentBody(Long departmentId, String usn, String email, String initialPassword) throws Exception {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("usn", usn);
        payload.put("firstName", "Test");
        payload.put("lastName", "Student");
        payload.put("email", email);
        payload.put("phone", "555-0100");
        payload.put("departmentId", departmentId);
        payload.put("semester", 1);
        payload.put("status", "Active");
        if (initialPassword != null) {
            payload.put("initialPassword", initialPassword);
        }
        return objectMapper.writeValueAsString(payload);
    }

    private String facultyBody(Long departmentId, String employeeId, String email, String initialPassword) throws Exception {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("employeeId", employeeId);
        payload.put("firstName", "Test");
        payload.put("lastName", "Faculty");
        payload.put("email", email);
        payload.put("phone", "555-0200");
        payload.put("departmentId", departmentId);
        payload.put("designation", "Assistant Professor");
        if (initialPassword != null) {
            payload.put("initialPassword", initialPassword);
        }
        return objectMapper.writeValueAsString(payload);
    }

    private String unique(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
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
