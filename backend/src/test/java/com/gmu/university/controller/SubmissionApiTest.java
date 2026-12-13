package com.gmu.university.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gmu.university.entity.Assignment;
import com.gmu.university.entity.Course;
import com.gmu.university.entity.Department;
import com.gmu.university.entity.Enrollment;
import com.gmu.university.entity.Faculty;
import com.gmu.university.entity.Student;
import com.gmu.university.entity.Submission;
import com.gmu.university.repository.AssignmentRepository;
import com.gmu.university.repository.AttendanceRecordRepository;
import com.gmu.university.repository.CourseRepository;
import com.gmu.university.repository.DepartmentRepository;
import com.gmu.university.repository.EnrollmentRepository;
import com.gmu.university.repository.FacultyRepository;
import com.gmu.university.repository.StudentRepository;
import com.gmu.university.repository.SubmissionRepository;
import com.gmu.university.repository.UserRepository;
import com.gmu.university.entity.User;
import com.gmu.university.security.Role;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDateTime;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SubmissionApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private FacultyRepository facultyRepository;
    @Autowired private StudentRepository studentRepository;
    @Autowired private CourseRepository courseRepository;
    @Autowired private EnrollmentRepository enrollmentRepository;
    @Autowired private AssignmentRepository assignmentRepository;
    @Autowired private SubmissionRepository submissionRepository;
    @Autowired private AttendanceRecordRepository attendanceRecordRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private Faculty sarah;
    private Faculty priya;
    private Student alice;
    private Student rahul;
    private Student unenrolledStudent;
    private Course sarahCourse;
    private Assignment openAssignment;
    private Assignment pastDueAssignment;
    private Assignment priyasAssignment;

    @BeforeEach
    void setup() {
        attendanceRecordRepository.deleteAll();
        submissionRepository.deleteAll();
        assignmentRepository.deleteAll();
        enrollmentRepository.deleteAll();
        courseRepository.deleteAll();
        studentRepository.deleteAll();
        facultyRepository.deleteAll();
        departmentRepository.deleteAll();

        Department department = new Department();
        department.setName("Computer Science");
        department.setCode("CSE");
        department = departmentRepository.save(department);

        sarah = new Faculty();
        sarah.setEmployeeId("FAC-SUB-1");
        sarah.setFirstName("Sarah");
        sarah.setLastName("Chen");
        sarah.setEmail("dr.sarah.chen@gmu.edu");
        sarah.setDepartment(department);
        sarah.setUser(userRepository.findByEmail("dr.sarah.chen@gmu.edu").orElseThrow());
        sarah = facultyRepository.save(sarah);

        User priyaUser = userRepository.findByEmail("dr.priya.nair@gmu.edu")
                .orElseGet(() -> userRepository.save(
                        new User("dr.priya.nair@gmu.edu", passwordEncoder.encode("faculty123"), Role.FACULTY, "Dr. Priya Nair")));
        priya = new Faculty();
        priya.setEmployeeId("FAC-SUB-2");
        priya.setFirstName("Priya");
        priya.setLastName("Nair");
        priya.setEmail("dr.priya.nair@gmu.edu");
        priya.setDepartment(department);
        priya.setUser(priyaUser);
        priya = facultyRepository.save(priya);

        sarahCourse = new Course();
        sarahCourse.setCode("CSE301");
        sarahCourse.setName("Data Structures");
        sarahCourse.setCredits(4);
        sarahCourse.setSemester(3);
        sarahCourse.setDepartment(department);
        sarahCourse.setFaculty(sarah);
        sarahCourse = courseRepository.save(sarahCourse);

        Course priyaCourse = new Course();
        priyaCourse.setCode("ECE201");
        priyaCourse.setName("Signals");
        priyaCourse.setCredits(3);
        priyaCourse.setSemester(3);
        priyaCourse.setDepartment(department);
        priyaCourse.setFaculty(priya);
        priyaCourse = courseRepository.save(priyaCourse);

        alice = new Student();
        alice.setUsn("GMU-SUB-1");
        alice.setFirstName("Alice");
        alice.setLastName("Johnson");
        alice.setEmail("alice.johnson@gmu.edu");
        alice.setSemester(3);
        alice.setDepartment(department);
        alice.setUser(userRepository.findByEmail("alice.johnson@gmu.edu").orElseThrow());
        alice = studentRepository.save(alice);

        User rahulUser = userRepository.findByEmail("rahul.sharma@gmu.edu")
                .orElseGet(() -> userRepository.save(
                        new User("rahul.sharma@gmu.edu", passwordEncoder.encode("student123"), Role.STUDENT, "Rahul Sharma")));
        rahul = new Student();
        rahul.setUsn("GMU-SUB-3");
        rahul.setFirstName("Rahul");
        rahul.setLastName("Sharma");
        rahul.setEmail("rahul.sharma@gmu.edu");
        rahul.setSemester(3);
        rahul.setDepartment(department);
        rahul.setUser(rahulUser);
        rahul = studentRepository.save(rahul);

        unenrolledStudent = new Student();
        unenrolledStudent.setUsn("GMU-SUB-2");
        unenrolledStudent.setFirstName("Bob");
        unenrolledStudent.setLastName("Unenrolled");
        unenrolledStudent.setEmail("bob.unenrolled@gmu.edu");
        unenrolledStudent.setSemester(3);
        unenrolledStudent.setDepartment(department);
        unenrolledStudent = studentRepository.save(unenrolledStudent);

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(alice);
        enrollment.setCourse(sarahCourse);
        enrollment.setStatus("ACTIVE");
        enrollment.setAcademicYear("2025-26");
        enrollment.setSemester(3);
        enrollment.setEnrolledAt(LocalDateTime.of(2026, 1, 1, 0, 0));
        enrollmentRepository.save(enrollment);

        Enrollment rahulEnrollment = new Enrollment();
        rahulEnrollment.setStudent(rahul);
        rahulEnrollment.setCourse(sarahCourse);
        rahulEnrollment.setStatus("ACTIVE");
        rahulEnrollment.setAcademicYear("2025-26");
        rahulEnrollment.setSemester(3);
        rahulEnrollment.setEnrolledAt(LocalDateTime.of(2026, 1, 1, 0, 0));
        enrollmentRepository.save(rahulEnrollment);

        openAssignment = new Assignment();
        openAssignment.setCourse(sarahCourse);
        openAssignment.setTitle("Open Assignment");
        openAssignment.setDescription("Submit this");
        openAssignment.setDueDate(LocalDateTime.now().plusDays(2));
        openAssignment.setTotalMarks(100);
        openAssignment.setCreatedBy(sarah);
        openAssignment = assignmentRepository.save(openAssignment);

        pastDueAssignment = new Assignment();
        pastDueAssignment.setCourse(sarahCourse);
        pastDueAssignment.setTitle("Past Due");
        pastDueAssignment.setDescription("Too late");
        pastDueAssignment.setDueDate(LocalDateTime.now().minusDays(1));
        pastDueAssignment.setTotalMarks(100);
        pastDueAssignment.setCreatedBy(sarah);
        pastDueAssignment = assignmentRepository.save(pastDueAssignment);

        priyasAssignment = new Assignment();
        priyasAssignment.setCourse(priyaCourse);
        priyasAssignment.setTitle("Priya Assignment");
        priyasAssignment.setDescription("Other faculty");
        priyasAssignment.setDueDate(LocalDateTime.now().plusDays(2));
        priyasAssignment.setTotalMarks(50);
        priyasAssignment.setCreatedBy(priya);
        priyasAssignment = assignmentRepository.save(priyasAssignment);
    }

    @Test
    void studentCanSubmitOwnAssignmentAndItPersists() throws Exception {
        String token = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(post("/api/submissions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "status", "SUBMITTED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Submission saved"))
                .andExpect(jsonPath("$.data.studentId").value(alice.getId()))
                .andExpect(jsonPath("$.data.assignmentId").value(openAssignment.getId()))
                .andExpect(jsonPath("$.data.status").value("SUBMITTED"));

        mockMvc.perform(get("/api/submissions")
                        .param("studentId", String.valueOf(alice.getId()))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].fileName").value("answer.txt"));

        Submission saved = submissionRepository.findByAssignmentIdAndStudentId(openAssignment.getId(), alice.getId()).orElseThrow();
        assertThat(saved.getFileUrl()).isEqualTo("submissions/answer.txt");
    }

    @Test
    void studentCannotSubmitForAnotherStudent() throws Exception {
        String token = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(post("/api/submissions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", unenrolledStudent.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "status", "SUBMITTED"))))
                .andExpect(status().isForbidden());

        assertThat(submissionRepository.count()).isZero();
    }

    @Test
    void studentCannotSubmitAfterDeadline() throws Exception {
        String token = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(post("/api/submissions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", pastDueAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "late.txt",
                                "fileUrl", "submissions/late.txt",
                                "status", "SUBMITTED"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Assignment deadline has passed"));

        assertThat(submissionRepository.count()).isZero();
    }

    @Test
    void duplicateSubmissionUpdatesExistingRecord() throws Exception {
        String token = login("alice.johnson@gmu.edu", "student123");
        Map<String, Object> payload = Map.of(
                "assignmentId", openAssignment.getId(),
                "studentId", alice.getId(),
                "fileName", "answer.txt",
                "fileUrl", "submissions/answer.txt",
                "status", "SUBMITTED");

        mockMvc.perform(post("/api/submissions").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/submissions").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer-v2.txt",
                                "fileUrl", "submissions/answer-v2.txt",
                                "status", "SUBMITTED"))))
                .andExpect(status().isOk());

        assertThat(submissionRepository.count()).isEqualTo(1);
        Submission saved = submissionRepository.findByAssignmentIdAndStudentId(openAssignment.getId(), alice.getId()).orElseThrow();
        assertThat(saved.getFileName()).isEqualTo("answer-v2.txt");
        assertThat(saved.getAssignment().getId()).isEqualTo(openAssignment.getId());
        assertThat(saved.getStudent().getId()).isEqualTo(alice.getId());
    }

    @Test
    void facultyCanReviewAndGradeOwnStudentSubmission() throws Exception {
        String studentToken = login("alice.johnson@gmu.edu", "student123");
        String facultyToken = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/submissions")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "status", "SUBMITTED"))))
                .andExpect(status().isOk());

        Submission saved = submissionRepository.findByAssignmentIdAndStudentId(openAssignment.getId(), alice.getId()).orElseThrow();
        LocalDateTime submittedAt = saved.getSubmittedAt();

        mockMvc.perform(get("/api/submissions")
                        .param("assignmentId", String.valueOf(openAssignment.getId()))
                        .header("Authorization", "Bearer " + facultyToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].studentName").value("Alice Johnson"))
                .andExpect(jsonPath("$.data[0].studentUsn").value("GMU-SUB-1"));

        mockMvc.perform(put("/api/submissions/" + saved.getId())
                        .header("Authorization", "Bearer " + facultyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "marksObtained", 88,
                                "status", "GRADED",
                                "feedback", "Good work"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.marksObtained").value(88))
                .andExpect(jsonPath("$.data.feedback").value("Good work"))
                .andExpect(jsonPath("$.data.status").value("GRADED"));

        mockMvc.perform(get("/api/submissions")
                        .param("studentId", String.valueOf(alice.getId()))
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].marksObtained").value(88))
                .andExpect(jsonPath("$.data[0].feedback").value("Good work"));

        Submission graded = submissionRepository.findById(saved.getId()).orElseThrow();
        assertThat(graded.getSubmittedAt()).isEqualTo(submittedAt);
    }

    @Test
    void unrelatedFacultyCannotViewOrGradeSubmission() throws Exception {
        String studentToken = login("alice.johnson@gmu.edu", "student123");
        String otherFacultyToken = login("dr.priya.nair@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/submissions")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "status", "SUBMITTED"))))
                .andExpect(status().isOk());
        Submission saved = submissionRepository.findByAssignmentIdAndStudentId(openAssignment.getId(), alice.getId()).orElseThrow();

        mockMvc.perform(get("/api/submissions")
                        .param("assignmentId", String.valueOf(openAssignment.getId()))
                        .header("Authorization", "Bearer " + otherFacultyToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));

        mockMvc.perform(put("/api/submissions/" + saved.getId())
                        .header("Authorization", "Bearer " + otherFacultyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "marksObtained", 10,
                                "status", "GRADED",
                                "feedback", "nope"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void studentCannotViewOthersSubmissionOrSetMarks() throws Exception {
        String aliceToken = login("alice.johnson@gmu.edu", "student123");
        String rahulToken = login("rahul.sharma@gmu.edu", "student123");

        mockMvc.perform(post("/api/submissions")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "status", "SUBMITTED"))))
                .andExpect(status().isOk());
        Submission saved = submissionRepository.findByAssignmentIdAndStudentId(openAssignment.getId(), alice.getId()).orElseThrow();

        mockMvc.perform(get("/api/submissions/" + saved.getId())
                        .header("Authorization", "Bearer " + rahulToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/submissions")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "marksObtained", 99,
                                "feedback", "self grade",
                                "status", "GRADED"))))
                .andExpect(status().isOk());

        Submission after = submissionRepository.findById(saved.getId()).orElseThrow();
        assertThat(after.getMarksObtained()).isNull();
        assertThat(after.getFeedback()).isNull();
        assertThat(after.getStatus()).isEqualTo("SUBMITTED");
    }

    @Test
    void facultyCannotGradeInvalidMarksOrOtherFacultyAssignment() throws Exception {
        String studentToken = login("alice.johnson@gmu.edu", "student123");
        String facultyToken = login("dr.sarah.chen@gmu.edu", "faculty123");
        mockMvc.perform(post("/api/submissions")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "status", "SUBMITTED"))))
                .andExpect(status().isOk());
        Submission saved = submissionRepository.findByAssignmentIdAndStudentId(openAssignment.getId(), alice.getId()).orElseThrow();

        mockMvc.perform(put("/api/submissions/" + saved.getId())
                        .header("Authorization", "Bearer " + facultyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", openAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "marksObtained", 999,
                                "status", "GRADED",
                                "feedback", "bad"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/submissions/" + saved.getId())
                        .header("Authorization", "Bearer " + facultyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assignmentId", priyasAssignment.getId(),
                                "studentId", alice.getId(),
                                "fileName", "answer.txt",
                                "fileUrl", "submissions/answer.txt",
                                "marksObtained", 10,
                                "status", "GRADED",
                                "feedback", "bad"))))
                .andExpect(status().isForbidden());
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("identifier", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.token");
    }
}
