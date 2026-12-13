package com.gmu.university.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gmu.university.entity.AttendanceRecord;
import com.gmu.university.entity.Course;
import com.gmu.university.entity.Department;
import com.gmu.university.entity.Enrollment;
import com.gmu.university.entity.Faculty;
import com.gmu.university.entity.Student;
import com.gmu.university.repository.AttendanceRecordRepository;
import com.gmu.university.repository.CourseRepository;
import com.gmu.university.repository.DepartmentRepository;
import com.gmu.university.repository.EnrollmentRepository;
import com.gmu.university.repository.FacultyRepository;
import com.gmu.university.repository.StudentRepository;
import com.gmu.university.repository.UserRepository;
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

import java.time.LocalDate;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AnalyticsApiTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Autowired
    private FacultyRepository facultyRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private CourseRepository courseRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private AttendanceRecordRepository attendanceRecordRepository;

    private Long otherStudentId;

    @BeforeEach
    void resetAnalyticsData() {
        attendanceRecordRepository.deleteAll();
        enrollmentRepository.deleteAll();
        courseRepository.deleteAll();
        studentRepository.deleteAll();
        facultyRepository.deleteAll();
        departmentRepository.deleteAll();

        Department department = new Department();
        department.setName("Computer Science");
        department.setCode("CSE");
        department = departmentRepository.save(department);

        Faculty faculty = new Faculty();
        faculty.setEmployeeId("FAC001");
        faculty.setFirstName("Sarah");
        faculty.setLastName("Chen");
        faculty.setEmail("dr.sarah.chen@gmu.edu");
        faculty.setDepartment(department);
        faculty.setUser(userRepository.findByEmail("dr.sarah.chen@gmu.edu").orElseThrow());
        faculty = facultyRepository.save(faculty);

        Course course = new Course();
        course.setCode("CSE301");
        course.setName("Data Structures");
        course.setCredits(4);
        course.setSemester(6);
        course.setDepartment(department);
        course.setFaculty(faculty);
        course = courseRepository.save(course);

        Student student = new Student();
        student.setUsn("GMU2023001");
        student.setFirstName("Alice");
        student.setLastName("Johnson");
        student.setEmail("alice.johnson@gmu.edu");
        student.setDepartment(department);
        student.setSemester(6);
        student.setStatus("ACTIVE");
        student.setUser(userRepository.findByEmail("alice.johnson@gmu.edu").orElseThrow());
        student = studentRepository.save(student);

        Student other = new Student();
        other.setUsn("GMU2023999");
        other.setFirstName("Other");
        other.setLastName("Student");
        other.setEmail("other.student@gmu.edu");
        other.setDepartment(department);
        other.setSemester(6);
        other.setStatus("ACTIVE");
        otherStudentId = studentRepository.save(other).getId();

        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollment.setAcademicYear("2025-26");
        enrollment.setSemester(6);
        enrollment.setStatus("ENROLLED");
        enrollmentRepository.save(enrollment);

        attendanceRecordRepository.save(attendanceRecord(student, course, LocalDate.now().minusDays(2), "PRESENT"));
        attendanceRecordRepository.save(attendanceRecord(student, course, LocalDate.now().minusDays(1), "ABSENT"));
    }

    @Test
    void studentAnalyticsUsesRealRecordsAndConfiguredThreshold() throws Exception {
        String token = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(get("/api/student/analytics")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("student"))
                .andExpect(jsonPath("$.data.attendanceThreshold").value(75.0))
                .andExpect(jsonPath("$.data.enrolledCourses").value(1))
                .andExpect(jsonPath("$.data.attendance.totalClasses").value(2))
                .andExpect(jsonPath("$.data.attendance.percentage").value(50.0))
                .andExpect(jsonPath("$.data.attendanceByCourse.length()").value(1))
                .andExpect(jsonPath("$.data.lowAttendanceCourses.length()").value(1));
    }

    @Test
    void studentCannotViewAnotherStudentAnalytics() throws Exception {
        String token = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(get("/api/student/analytics")
                        .param("studentId", String.valueOf(otherStudentId))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminMustSpecifyStudentIdForStudentAnalytics() throws Exception {
        String token = login("admin@gmu.edu", "admin123");

        mockMvc.perform(get("/api/student/analytics")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void facultyAnalyticsIsScopedToFacultyProfile() throws Exception {
        String token = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(get("/api/faculty/analytics")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("faculty"))
                .andExpect(jsonPath("$.data.courses").value(1))
                .andExpect(jsonPath("$.data.students").value(1))
                .andExpect(jsonPath("$.data.attendance.percentage").value(50.0));
    }

    private AttendanceRecord attendanceRecord(Student student, Course course, LocalDate date, String status) {
        AttendanceRecord record = new AttendanceRecord();
        record.setStudent(student);
        record.setCourse(course);
        record.setAttendanceDate(date);
        record.setStatus(status);
        return record;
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
