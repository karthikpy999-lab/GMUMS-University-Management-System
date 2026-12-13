package com.gmu.university.controller;

import com.gmu.university.dto.AcademicDtos.CourseRequest;
import com.gmu.university.dto.AcademicDtos.DepartmentRequest;
import com.gmu.university.dto.AcademicDtos.EnrollmentRequest;
import com.gmu.university.dto.AcademicDtos.FacultyRequest;
import com.gmu.university.dto.AcademicDtos.StudentRequest;
import com.gmu.university.dto.ApiResponse;
import com.gmu.university.service.AcademicService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class AcademicController {

    private final AcademicService academicService;

    public AcademicController(AcademicService academicService) {
        this.academicService = academicService;
    }

    @GetMapping("/api/departments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listDepartments() {
        return ResponseEntity.ok(ApiResponse.ok(academicService.listDepartments()));
    }

    @GetMapping("/api/departments/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDepartment(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(academicService.getDepartment(id)));
    }

    @PostMapping("/api/departments")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createDepartment(@Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Department created", academicService.createDepartment(request)));
    }

    @PutMapping("/api/departments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateDepartment(@PathVariable Long id, @Valid @RequestBody DepartmentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Department updated", academicService.updateDepartment(id, request)));
    }

    @DeleteMapping("/api/departments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteDepartment(@PathVariable Long id) {
        academicService.deleteDepartment(id);
        return ResponseEntity.ok(ApiResponse.ok("Department deleted", Map.of("message", "Department deleted")));
    }

    @GetMapping("/api/faculty")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listFaculty() {
        return ResponseEntity.ok(ApiResponse.ok(academicService.listFaculty()));
    }

    @GetMapping("/api/faculty/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getFaculty(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(academicService.getFaculty(id)));
    }

    @PostMapping("/api/faculty")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createFaculty(@Valid @RequestBody FacultyRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Faculty created", academicService.createFaculty(request)));
    }

    @PutMapping("/api/faculty/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateFaculty(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.core.userdetails.UserDetails userDetails,
            @PathVariable Long id, @Valid @RequestBody FacultyRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Faculty updated", academicService.updateFaculty(userDetails == null ? "" : userDetails.getUsername(), id, request)));
    }

    @DeleteMapping("/api/faculty/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteFaculty(@PathVariable Long id) {
        academicService.deleteFaculty(id);
        return ResponseEntity.ok(ApiResponse.ok("Faculty deleted", Map.of("message", "Faculty deleted")));
    }

    @GetMapping("/api/students")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listStudents(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.core.userdetails.UserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.ok(academicService.listStudents(userDetails == null ? "" : userDetails.getUsername())));
    }

    @GetMapping("/api/students/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStudent(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.core.userdetails.UserDetails userDetails,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(academicService.getStudent(userDetails == null ? "" : userDetails.getUsername(), id)));
    }

    @PostMapping("/api/students")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createStudent(@Valid @RequestBody StudentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Student created", academicService.createStudent(request)));
    }

    @PutMapping("/api/students/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','STUDENT')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateStudent(
            @org.springframework.security.core.annotation.AuthenticationPrincipal org.springframework.security.core.userdetails.UserDetails userDetails,
            @PathVariable Long id, @Valid @RequestBody StudentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Student updated", academicService.updateStudent(userDetails == null ? "" : userDetails.getUsername(), id, request)));
    }

    @DeleteMapping("/api/students/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteStudent(@PathVariable Long id) {
        academicService.deleteStudent(id);
        return ResponseEntity.ok(ApiResponse.ok("Student deleted", Map.of("message", "Student deleted")));
    }

    @GetMapping("/api/courses")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listCourses() {
        return ResponseEntity.ok(ApiResponse.ok(academicService.listCourses()));
    }

    @GetMapping("/api/courses/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getCourse(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(academicService.getCourse(id)));
    }

    @PostMapping("/api/courses")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createCourse(@Valid @RequestBody CourseRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Course created", academicService.createCourse(request)));
    }

    @PutMapping("/api/courses/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateCourse(@PathVariable Long id, @Valid @RequestBody CourseRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Course updated", academicService.updateCourse(id, request)));
    }

    @DeleteMapping("/api/courses/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteCourse(@PathVariable Long id) {
        academicService.deleteCourse(id);
        return ResponseEntity.ok(ApiResponse.ok("Course deleted", Map.of("message", "Course deleted")));
    }

    @GetMapping("/api/enrollments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listEnrollments() {
        return ResponseEntity.ok(ApiResponse.ok(academicService.listEnrollments()));
    }

    @GetMapping("/api/enrollments/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getEnrollment(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(academicService.getEnrollment(id)));
    }

    @PostMapping("/api/enrollments")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createEnrollment(@Valid @RequestBody EnrollmentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Enrollment created", academicService.createEnrollment(request)));
    }

    @PutMapping("/api/enrollments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateEnrollment(@PathVariable Long id, @Valid @RequestBody EnrollmentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Enrollment updated", academicService.updateEnrollment(id, request)));
    }

    @DeleteMapping("/api/enrollments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteEnrollment(@PathVariable Long id) {
        academicService.deleteEnrollment(id);
        return ResponseEntity.ok(ApiResponse.ok("Enrollment deleted", Map.of("message", "Enrollment deleted")));
    }

    @GetMapping("/api/reports/summary")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSummaryReport() {
        return ResponseEntity.ok(ApiResponse.ok(academicService.getSummaryReport()));
    }
}



