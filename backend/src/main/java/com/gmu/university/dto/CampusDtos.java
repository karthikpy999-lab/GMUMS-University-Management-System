package com.gmu.university.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public final class CampusDtos {

    private CampusDtos() {
    }

    public record TimetableEntryRequest(
            @NotNull(message = "Course id is required") @Positive(message = "Course id must be positive") Long courseId,
            @Positive(message = "Faculty id must be positive") Long facultyId,
            @NotBlank(message = "Day of week is required") @Size(max = 20, message = "Day of week must not exceed 20 characters") String dayOfWeek,
            @NotNull(message = "Start time is required") LocalTime startTime,
            @NotNull(message = "End time is required") LocalTime endTime,
            @Size(max = 40, message = "Room must not exceed 40 characters") String room,
            @Min(value = 1, message = "Semester must be between 1 and 12") @Max(value = 12, message = "Semester must be between 1 and 12") int semester,
            @NotBlank(message = "Academic year is required") @Size(max = 20, message = "Academic year must not exceed 20 characters") String academicYear,
            @Size(max = 20, message = "Section must not exceed 20 characters") String section) {
    }

    public record AttendanceRequest(
            @NotNull(message = "Student id is required") @Positive(message = "Student id must be positive") Long studentId,
            @NotNull(message = "Course id is required") @Positive(message = "Course id must be positive") Long courseId,
            @NotNull(message = "Attendance date is required") LocalDate attendanceDate,
            @NotBlank(message = "Status is required") @Size(max = 20, message = "Status must not exceed 20 characters") String status,
            @Positive(message = "Marked by must be positive") Long markedBy,
            @Size(max = 500, message = "Remarks must not exceed 500 characters") String remarks) {
    }

    public record AssignmentRequest(
            @NotNull(message = "Course id is required") @Positive(message = "Course id must be positive") Long courseId,
            @NotBlank(message = "Title is required") @Size(max = 200, message = "Title must not exceed 200 characters") String title,
            @Size(max = 2000, message = "Description must not exceed 2000 characters") String description,
            @NotNull(message = "Due date is required") LocalDateTime dueDate,
            @Min(value = 1, message = "Total marks must be at least 1") @Max(value = 10000, message = "Total marks must not exceed 10000") int totalMarks,
            @Positive(message = "Created by must be positive") Long createdBy) {
    }

    public record SubmissionRequest(
            @NotNull(message = "Assignment id is required") @Positive(message = "Assignment id must be positive") Long assignmentId,
            @NotNull(message = "Student id is required") @Positive(message = "Student id must be positive") Long studentId,
            @NotBlank(message = "File name is required") @Size(max = 255, message = "File name must not exceed 255 characters") String fileName,
            @NotBlank(message = "File URL is required") @Size(max = 1000, message = "File URL must not exceed 1000 characters") String fileUrl,
            @Min(value = 0, message = "Marks obtained cannot be negative") @Max(value = 10000, message = "Marks obtained must not exceed 10000") Integer marksObtained,
            @NotBlank(message = "Status is required") @Size(max = 20, message = "Status must not exceed 20 characters") String status,
            @Size(max = 1000, message = "Feedback must not exceed 1000 characters") String feedback) {
    }

    public record ExaminationRequest(
            @NotNull(message = "Course id is required") @Positive(message = "Course id must be positive") Long courseId,
            @NotBlank(message = "Title is required") @Size(max = 200, message = "Title must not exceed 200 characters") String title,
            @NotBlank(message = "Exam type is required") @Size(max = 40, message = "Exam type must not exceed 40 characters") String examType,
            @NotNull(message = "Exam date is required") LocalDate examDate,
            LocalTime startTime,
            LocalTime endTime,
            @Min(value = 1, message = "Duration must be at least 1 minute") @Max(value = 1440, message = "Duration must not exceed 1440 minutes") Integer durationMinutes,
            @Min(value = 1, message = "Total marks must be at least 1") @Max(value = 10000, message = "Total marks must not exceed 10000") int totalMarks,
            @Size(max = 120, message = "Location must not exceed 120 characters") String location) {
    }

    public record ResultRequest(
            @NotNull(message = "Student id is required") @Positive(message = "Student id must be positive") Long studentId,
            @NotNull(message = "Course id is required") @Positive(message = "Course id must be positive") Long courseId,
            @Positive(message = "Examination id must be positive") Long examinationId,
            @Min(value = 0, message = "Marks obtained cannot be negative") @Max(value = 10000, message = "Marks obtained must not exceed 10000") int marksObtained,
            @Min(value = 1, message = "Total marks must be at least 1") @Max(value = 10000, message = "Total marks must not exceed 10000") int totalMarks,
            @Size(max = 10, message = "Grade must not exceed 10 characters") String grade,
            @Size(max = 20, message = "Status must not exceed 20 characters") String status) {
    }

    public record AnnouncementRequest(
            @NotBlank(message = "Title is required") @Size(max = 200, message = "Title must not exceed 200 characters") String title,
            @NotBlank(message = "Content is required") @Size(max = 4000, message = "Content must not exceed 4000 characters") String content,
            @Size(max = 40, message = "Category must not exceed 40 characters") String category,
            @Size(max = 20, message = "Target role must not exceed 20 characters") String targetRole,
            LocalDateTime publishedAt,
            boolean active) {
    }

    public record EventRequest(
            @NotBlank(message = "Title is required") @Size(max = 200, message = "Title must not exceed 200 characters") String title,
            @Size(max = 3000, message = "Description must not exceed 3000 characters") String description,
            @NotNull(message = "Start time is required") LocalDateTime startTime,
            @NotNull(message = "End time is required") LocalDateTime endTime,
            @Size(max = 160, message = "Location must not exceed 160 characters") String location,
            @Size(max = 40, message = "Category must not exceed 40 characters") String category,
            @Size(max = 120, message = "Organizer must not exceed 120 characters") String organizer,
            boolean active) {
    }

    public record NotificationRequest(
            @NotBlank(message = "Title is required") @Size(max = 200, message = "Title must not exceed 200 characters") String title,
            @NotBlank(message = "Message is required") @Size(max = 2000, message = "Message must not exceed 2000 characters") String message,
            @Size(max = 40, message = "Type must not exceed 40 characters") String type,
            @Size(max = 500, message = "Link URL must not exceed 500 characters") String linkUrl,
            boolean read) {
    }
}
