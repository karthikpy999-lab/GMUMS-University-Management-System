package com.gmu.university.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gmu.university.entity.Faculty;
import com.gmu.university.entity.Student;
import com.gmu.university.repository.FacultyRepository;
import com.gmu.university.repository.StudentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthIdentifierTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private FacultyRepository facultyRepository;

    @Test
    void studentCanAuthenticateWithUsn() throws Exception {
        Student student = studentRepository.findByUsnIgnoreCase("GMU2023001").orElseGet(() -> {
            Student created = new Student();
            created.setUsn("GMU2023001");
            return created;
        });
        student.setFirstName("Alice");
        student.setLastName("Johnson");
        student.setEmail("alice.johnson@gmu.edu");
        student.setSemester(6);
        student.setStatus("ACTIVE");
        studentRepository.saveAndFlush(student);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "GMU2023001",
                                "password", "student123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.role").value("student"))
                .andExpect(jsonPath("$.data.user.usn").value("GMU2023001"))
                .andExpect(jsonPath("$.data.user.semester").value(6));
    }

    @Test
    void facultyCanAuthenticateWithEmployeeId() throws Exception {
        Faculty faculty = facultyRepository.findByEmployeeIdIgnoreCase("FAC001").orElseGet(() -> {
            Faculty created = new Faculty();
            created.setEmployeeId("FAC001");
            return created;
        });
        faculty.setFirstName("Sarah");
        faculty.setLastName("Chen");
        faculty.setEmail("dr.sarah.chen@gmu.edu");
        faculty.setDesignation("Professor");
        facultyRepository.saveAndFlush(faculty);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "FAC001",
                                "password", "faculty123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andExpect(jsonPath("$.data.user.role").value("faculty"))
                .andExpect(jsonPath("$.data.user.employeeId").value("FAC001"));
    }

    @Test
    void emailIdentifierStillWorks() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "admin@gmu.edu",
                                "password", "admin123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.user.role").value("admin"));
    }

    @Test
    void unknownIdentifierIsRejected() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "identifier", "UNKNOWN-123",
                                "password", "student123"
                        ))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void missingIdentifierIsBadRequest() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "password", "student123"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }
}
