package com.gmu.university.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class AcademicDtos {

    public record DepartmentRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 20) String code,
            @Size(max = 120) String head,
            @Size(max = 500) String description
    ) {
    }

    public record FacultyRequest(
            @NotBlank @Size(max = 40) String employeeId,
            @NotBlank @Size(max = 80) String firstName,
            @NotBlank @Size(max = 80) String lastName,
            @NotBlank @Email @Size(max = 120) String email,
            @Size(max = 40) String phone,
            @NotNull @Positive Long departmentId,
            @Size(max = 80) String designation,
            LocalDate joinDate,
            @Size(min = 8, max = 72, message = "Initial password must be between 8 and 72 characters") String initialPassword
    ) {
    }

    public record StudentRequest(
            @NotBlank @Size(max = 40) String usn,
            @NotBlank @Size(max = 80) String firstName,
            @NotBlank @Size(max = 80) String lastName,
            @NotBlank @Email @Size(max = 120) String email,
            @Size(max = 40) String phone,
            @NotNull @Positive Long departmentId,
            @Min(1) @Max(12) int semester,
            LocalDate enrollmentDate,
            @Size(max = 20) String status,
            @Size(min = 8, max = 72, message = "Initial password must be between 8 and 72 characters") String initialPassword
    ) {
    }

    public record CourseRequest(
            @NotBlank @Size(max = 30) String code,
            @NotBlank @Size(max = 160) String name,
            @NotNull @Positive Long departmentId,
            @Positive Long facultyId,
            @Positive @Max(20) int credits,
            @Min(1) @Max(12) int semester,
            @Size(max = 500) String description
    ) {
    }

    public record EnrollmentRequest(
            @NotNull @Positive Long studentId,
            @NotNull @Positive Long courseId,
            @NotBlank @Size(max = 20) String academicYear,
            @Min(1) @Max(12) int semester,
            @Size(max = 20) String status
    ) {
    }
}
