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
import org.junit.jupiter.api.AfterEach;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AttendanceApiTest {

    private static final LocalDate ATTENDANCE_DATE = LocalDate.of(2026, 12, 1);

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

    private Faculty sarah;
    private Faculty otherFaculty;
    private Student alice;
    private Student unenrolledStudent;
    private Course sarahCourse;
    private Course otherCourse;

    @BeforeEach
    void resetAttendanceData() {
        deleteAllData();

        Department department = new Department();
        department.setName("Computer Science");
        department.setCode("CSE");
        department = departmentRepository.save(department);

        sarah = new Faculty();
        sarah.setEmployeeId("FAC-ATT-1");
        sarah.setFirstName("Sarah");
        sarah.setLastName("Chen");
        sarah.setEmail("dr.sarah.chen@gmu.edu");
        sarah.setDepartment(department);
        sarah.setUser(userRepository.findByEmail("dr.sarah.chen@gmu.edu").orElseThrow());
        sarah = facultyRepository.save(sarah);

        otherFaculty = new Faculty();
        otherFaculty.setEmployeeId("FAC-ATT-2");
        otherFaculty.setFirstName("Other");
        otherFaculty.setLastName("Faculty");
        otherFaculty.setEmail("other.faculty@gmu.edu");
        otherFaculty.setDepartment(department);
        otherFaculty = facultyRepository.save(otherFaculty);

        sarahCourse = courseRepository.save(course(department, sarah, "CSE401", "Operating Systems"));
        otherCourse = courseRepository.save(course(department, otherFaculty, "CSE402", "Compilers"));

        alice = studentRepository.save(student(department, "GMU-ATT-1", "Alice", "Johnson",
                "alice.johnson@gmu.edu", "alice.johnson@gmu.edu"));
        unenrolledStudent = studentRepository.save(student(department, "GMU-ATT-2", "Bob", "Unenrolled",
                "bob.unenrolled@gmu.edu", null));

        enrollmentRepository.save(enrollment(alice, sarahCourse));
    }

    @Test
    void facultyMarkUsesAuthenticatedIdentityAndStaysIdempotent() throws Exception {
        String token = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", alice.getId(),
                                "courseId", sarahCourse.getId(),
                                "attendanceDate", ATTENDANCE_DATE.toString(),
                                "status", "present",
                                "markedBy", 999999L))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PRESENT"))
                .andExpect(jsonPath("$.data.markedBy").value(sarah.getId()));

        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", alice.getId(),
                                "courseId", sarahCourse.getId(),
                                "attendanceDate", ATTENDANCE_DATE.toString(),
                                "status", "absent"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ABSENT"))
                .andExpect(jsonPath("$.data.markedBy").value(sarah.getId()));

        assertThat(attendanceRecordRepository
                .findByCourseIdAndAttendanceDateBetween(sarahCourse.getId(), ATTENDANCE_DATE, ATTENDANCE_DATE))
                .hasSize(1)
                .allSatisfy(record -> {
                    assertThat(record.getStudent().getId()).isEqualTo(alice.getId());
                    assertThat(record.getMarkedBy().getId()).isEqualTo(sarah.getId());
                });
    }

    @Test
    void facultyCannotMarkAttendanceForAnotherFacultyCourse() throws Exception {
        String token = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", alice.getId(),
                                "courseId", otherCourse.getId(),
                                "attendanceDate", ATTENDANCE_DATE.toString(),
                                "status", "present"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void facultyCannotMarkStudentNotEnrolledInCourse() throws Exception {
        String token = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", unenrolledStudent.getId(),
                                "courseId", sarahCourse.getId(),
                                "attendanceDate", ATTENDANCE_DATE.toString(),
                                "status", "present"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Student is not enrolled in this course"));
    }

    @Test
    void facultyCannotMarkInvalidStatus() throws Exception {
        String token = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", alice.getId(),
                                "courseId", sarahCourse.getId(),
                                "attendanceDate", ATTENDANCE_DATE.toString(),
                                "status", "LATE"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Attendance status must be PRESENT or ABSENT"));

        assertThat(attendanceRecordRepository.count()).isZero();
    }

    @Test
    void facultyCannotMarkFutureAttendanceDate() throws Exception {
        String token = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", alice.getId(),
                                "courseId", sarahCourse.getId(),
                                "attendanceDate", LocalDate.now().plusDays(1).toString(),
                                "status", "PRESENT"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Attendance date cannot be in the future"));

        assertThat(attendanceRecordRepository.count()).isZero();
    }

    @Test
    void facultySaveIsPersistedAndReturnedByCourseDateQuery() throws Exception {
        String token = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", alice.getId(),
                                "courseId", sarahCourse.getId(),
                                "attendanceDate", ATTENDANCE_DATE.toString(),
                                "status", "present"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Attendance saved"))
                .andExpect(jsonPath("$.data.studentId").value(alice.getId()))
                .andExpect(jsonPath("$.data.courseId").value(sarahCourse.getId()))
                .andExpect(jsonPath("$.data.status").value("PRESENT"));

        mockMvc.perform(get("/api/attendance")
                        .param("courseId", String.valueOf(sarahCourse.getId()))
                        .param("from", ATTENDANCE_DATE.toString())
                        .param("to", ATTENDANCE_DATE.toString())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].studentId").value(alice.getId()))
                .andExpect(jsonPath("$.data[0].status").value("PRESENT"));

        assertThat(attendanceRecordRepository.findByStudentIdAndCourseIdAndAttendanceDate(
                alice.getId(), sarahCourse.getId(), ATTENDANCE_DATE)).isPresent();
    }

    @Test
    void studentCanReadOwnAttendanceButNotAnotherStudent() throws Exception {
        attendanceRecordRepository.save(record(alice, sarahCourse, "PRESENT"));
        String token = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(get("/api/attendance")
                        .param("studentId", String.valueOf(alice.getId()))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].status").value("PRESENT"));

        mockMvc.perform(get("/api/attendance")
                        .param("studentId", String.valueOf(unenrolledStudent.getId()))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void studentReadsOwnSavedAttendanceWithoutSupplyingStudentId() throws Exception {
        String facultyToken = login("dr.sarah.chen@gmu.edu", "faculty123");
        markAttendance(facultyToken, alice, sarahCourse, ATTENDANCE_DATE, "present");

        String studentToken = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(get("/api/attendance")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].studentId").value(alice.getId()))
                .andExpect(jsonPath("$.data[0].courseCode").value("CSE401"))
                .andExpect(jsonPath("$.data[0].courseName").value("Operating Systems"))
                .andExpect(jsonPath("$.data[0].status").value("PRESENT"));
    }

    @Test
    void studentAttendanceIsEmptyUntilFacultySaveSucceeds() throws Exception {
        String studentToken = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(get("/api/attendance")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));

        String facultyToken = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + facultyToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", unenrolledStudent.getId(),
                                "courseId", sarahCourse.getId(),
                                "attendanceDate", ATTENDANCE_DATE.toString(),
                                "status", "present"))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/attendance")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));

        assertThat(attendanceRecordRepository.count()).isZero();
    }

    @Test
    void facultySavedAttendanceAppearsForStudentWithHistory() throws Exception {
        String facultyToken = login("dr.sarah.chen@gmu.edu", "faculty123");
        LocalDate nextDay = ATTENDANCE_DATE.plusDays(1);

        markAttendance(facultyToken, alice, sarahCourse, ATTENDANCE_DATE, "present");
        markAttendance(facultyToken, alice, sarahCourse, nextDay, "absent");

        String studentToken = login("alice.johnson@gmu.edu", "student123");

        mockMvc.perform(get("/api/attendance")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[*].status", containsInAnyOrder("PRESENT", "ABSENT")))
                .andExpect(jsonPath("$.data[*].attendanceDate", containsInAnyOrder(
                        ATTENDANCE_DATE.toString(), nextDay.toString())));

        assertThat(attendanceRecordRepository.findByStudentId(alice.getId())).hasSize(2);
    }

    @Test
    void facultyCannotReadOrDeleteAnotherFacultyAttendance() throws Exception {
        AttendanceRecord otherRecord = attendanceRecordRepository.save(record(unenrolledStudent, otherCourse, "PRESENT"));
        String token = login("dr.sarah.chen@gmu.edu", "faculty123");

        mockMvc.perform(get("/api/attendance")
                        .param("courseId", String.valueOf(otherCourse.getId()))
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/attendance/" + otherRecord.getId())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/attendance/" + otherRecord.getId())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        assertThat(attendanceRecordRepository.findById(otherRecord.getId())).isPresent();
    }

    @AfterEach
    void cleanUp() {
        deleteAllData();
    }

    private void deleteAllData() {
        attendanceRecordRepository.deleteAll();
        enrollmentRepository.deleteAll();
        courseRepository.deleteAll();
        studentRepository.deleteAll();
        facultyRepository.deleteAll();
        departmentRepository.deleteAll();
    }

    private Course course(Department department, Faculty faculty, String code, String name) {
        Course course = new Course();
        course.setCode(code);
        course.setName(name);
        course.setCredits(4);
        course.setSemester(6);
        course.setDepartment(department);
        course.setFaculty(faculty);
        return course;
    }

    private Student student(Department department, String usn, String firstName, String lastName,
                            String email, String userEmail) {
        Student student = new Student();
        student.setUsn(usn);
        student.setFirstName(firstName);
        student.setLastName(lastName);
        student.setEmail(email);
        student.setDepartment(department);
        student.setSemester(6);
        student.setStatus("ACTIVE");
        if (userEmail != null) {
            student.setUser(userRepository.findByEmail(userEmail).orElseThrow());
        }
        return student;
    }

    private Enrollment enrollment(Student student, Course course) {
        Enrollment enrollment = new Enrollment();
        enrollment.setStudent(student);
        enrollment.setCourse(course);
        enrollment.setAcademicYear("2025-26");
        enrollment.setSemester(6);
        enrollment.setStatus("ENROLLED");
        return enrollment;
    }

    private AttendanceRecord record(Student student, Course course, String status) {
        AttendanceRecord record = new AttendanceRecord();
        record.setStudent(student);
        record.setCourse(course);
        record.setAttendanceDate(ATTENDANCE_DATE);
        record.setStatus(status);
        return record;
    }

    private void markAttendance(String token, Student student, Course course, LocalDate date, String status)
            throws Exception {
        mockMvc.perform(post("/api/attendance")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "studentId", student.getId(),
                                "courseId", course.getId(),
                                "attendanceDate", date.toString(),
                                "status", status))))
                .andExpect(status().isOk());
    }

    private String login(String identifier, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("identifier", identifier, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.data.token");
    }
}
