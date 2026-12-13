package com.gmu.university.controller;

import com.gmu.university.dto.ApiResponse;
import com.gmu.university.dto.CampusDtos;
import com.gmu.university.service.CampusService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
public class CampusController {

    private final CampusService campusService;

    public CampusController(CampusService campusService) {
        this.campusService = campusService;
    }

    @GetMapping("/api/timetable")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listTimetable(
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) Long facultyId) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listTimetable(semester, academicYear, facultyId)));
    }

    @GetMapping("/api/timetable/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getTimetableEntry(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getTimetableEntry(id)));
    }

    @PostMapping("/api/timetable")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createTimetableEntry(
            @Valid @RequestBody CampusDtos.TimetableEntryRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Timetable entry created", campusService.createTimetableEntry(request)));
    }

    @PutMapping("/api/timetable/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateTimetableEntry(
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.TimetableEntryRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Timetable entry updated", campusService.updateTimetableEntry(id, request)));
    }

    @DeleteMapping("/api/timetable/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteTimetableEntry(@PathVariable Long id) {
        campusService.deleteTimetableEntry(id);
        return ResponseEntity.ok(ApiResponse.ok("Timetable entry deleted", deleted("timetable entry")));
    }

    @GetMapping("/api/attendance")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listAttendance(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(ApiResponse.ok(
                campusService.listAttendance(currentEmail(userDetails), studentId, courseId, from, to)));
    }

    @GetMapping("/api/attendance/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAttendanceRecord(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getAttendanceRecord(currentEmail(userDetails), id)));
    }

    @PostMapping("/api/attendance")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createAttendanceRecord(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CampusDtos.AttendanceRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Attendance saved",
                campusService.createAttendanceRecord(currentEmail(userDetails), request)));
    }

    @PutMapping("/api/attendance/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateAttendanceRecord(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.AttendanceRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Attendance updated",
                campusService.updateAttendanceRecord(currentEmail(userDetails), id, request)));
    }

    @DeleteMapping("/api/attendance/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteAttendanceRecord(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        campusService.deleteAttendanceRecord(currentEmail(userDetails), id);
        return ResponseEntity.ok(ApiResponse.ok("Attendance record deleted", deleted("attendance record")));
    }

    @GetMapping("/api/assignments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listAssignments(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long createdBy) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listAssignments(currentEmail(userDetails), courseId, createdBy)));
    }

    @GetMapping("/api/assignments/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAssignment(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getAssignment(currentEmail(userDetails), id)));
    }

    @PostMapping("/api/assignments")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createAssignment(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CampusDtos.AssignmentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Assignment created", campusService.createAssignment(currentEmail(userDetails), request)));
    }

    @PutMapping("/api/assignments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateAssignment(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.AssignmentRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Assignment updated", campusService.updateAssignment(currentEmail(userDetails), id, request)));
    }

    @DeleteMapping("/api/assignments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteAssignment(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        campusService.deleteAssignment(currentEmail(userDetails), id);
        return ResponseEntity.ok(ApiResponse.ok("Assignment deleted", deleted("assignment")));
    }

    @GetMapping("/api/submissions")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listSubmissions(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) Long assignmentId,
            @RequestParam(required = false) Long studentId) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listSubmissions(currentEmail(userDetails), assignmentId, studentId)));
    }

    @GetMapping("/api/submissions/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSubmission(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getSubmission(currentEmail(userDetails), id)));
    }

    @PostMapping("/api/submissions")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createSubmission(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CampusDtos.SubmissionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Submission saved", campusService.createSubmission(currentEmail(userDetails), request)));
    }

    @PutMapping("/api/submissions/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateSubmission(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.SubmissionRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Submission updated", campusService.updateSubmission(currentEmail(userDetails), id, request)));
    }

    @DeleteMapping("/api/submissions/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteSubmission(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        campusService.deleteSubmission(currentEmail(userDetails), id);
        return ResponseEntity.ok(ApiResponse.ok("Submission deleted", deleted("submission")));
    }

    @GetMapping("/api/examinations")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listExaminations(
            @RequestParam(required = false) Long courseId) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listExaminations(courseId)));
    }

    @GetMapping("/api/examinations/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getExamination(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getExamination(id)));
    }

    @PostMapping("/api/examinations")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createExamination(
            @Valid @RequestBody CampusDtos.ExaminationRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Examination created", campusService.createExamination(request)));
    }

    @PutMapping("/api/examinations/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateExamination(
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.ExaminationRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Examination updated", campusService.updateExamination(id, request)));
    }

    @DeleteMapping("/api/examinations/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteExamination(@PathVariable Long id) {
        campusService.deleteExamination(id);
        return ResponseEntity.ok(ApiResponse.ok("Examination deleted", deleted("examination")));
    }

    @GetMapping("/api/results")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listResults(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long examinationId) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listResults(currentEmail(userDetails), studentId, courseId, examinationId)));
    }

    @GetMapping("/api/results/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getResult(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getResult(currentEmail(userDetails), id)));
    }

    @PostMapping("/api/results")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createResult(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody CampusDtos.ResultRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Result saved", campusService.createResult(currentEmail(userDetails), request)));
    }

    @PutMapping("/api/results/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateResult(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.ResultRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Result updated", campusService.updateResult(currentEmail(userDetails), id, request)));
    }

    @DeleteMapping("/api/results/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteResult(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {
        campusService.deleteResult(currentEmail(userDetails), id);
        return ResponseEntity.ok(ApiResponse.ok("Result deleted", deleted("result")));
    }

    @GetMapping("/api/announcements")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listAnnouncements() {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listAnnouncements()));
    }

    @GetMapping("/api/announcements/active")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listActiveAnnouncements() {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listActiveAnnouncements()));
    }

    @GetMapping("/api/announcements/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAnnouncement(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getAnnouncement(id)));
    }

    @PostMapping("/api/announcements")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createAnnouncement(
            @Valid @RequestBody CampusDtos.AnnouncementRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Announcement created", campusService.createAnnouncement(request)));
    }

    @PutMapping("/api/announcements/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateAnnouncement(
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.AnnouncementRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Announcement updated", campusService.updateAnnouncement(id, request)));
    }

    @DeleteMapping("/api/announcements/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteAnnouncement(@PathVariable Long id) {
        campusService.deleteAnnouncement(id);
        return ResponseEntity.ok(ApiResponse.ok("Announcement deleted", deleted("announcement")));
    }

    @GetMapping("/api/events")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listEvents() {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listEvents()));
    }

    @GetMapping("/api/events/upcoming")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listUpcomingEvents() {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listUpcomingEvents()));
    }

    @GetMapping("/api/events/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getEvent(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getEvent(id)));
    }

    @PostMapping("/api/events")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createEvent(
            @Valid @RequestBody CampusDtos.EventRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Event created", campusService.createEvent(request)));
    }

    @PutMapping("/api/events/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateEvent(
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.EventRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Event updated", campusService.updateEvent(id, request)));
    }

    @DeleteMapping("/api/events/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteEvent(@PathVariable Long id) {
        campusService.deleteEvent(id);
        return ResponseEntity.ok(ApiResponse.ok("Event deleted", deleted("event")));
    }

    @GetMapping("/api/notifications")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listNotifications(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "false") boolean unreadOnly) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listNotifications(currentEmail(userDetails), unreadOnly)));
    }

    @GetMapping("/api/notifications/mine")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listMyNotifications(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(defaultValue = "false") boolean unreadOnly) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.listNotifications(currentEmail(userDetails), unreadOnly)));
    }

    @GetMapping("/api/notifications/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getNotification(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.ok(campusService.getNotification(id, currentEmail(userDetails))));
    }

    @PostMapping("/api/notifications")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createNotification(
            @Valid @RequestBody CampusDtos.NotificationRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.ok("Notification created",
                campusService.createNotification(request, currentEmail(userDetails))));
    }

    @PutMapping("/api/notifications/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateNotification(
            @PathVariable Long id,
            @Valid @RequestBody CampusDtos.NotificationRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.ok("Notification updated",
                campusService.updateNotification(id, request, currentEmail(userDetails))));
    }

    @DeleteMapping("/api/notifications/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, String>>> deleteNotification(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        campusService.deleteNotification(id, currentEmail(userDetails));
        return ResponseEntity.ok(ApiResponse.ok("Notification deleted", deleted("notification")));
    }

    private static String currentEmail(UserDetails userDetails) {
        return userDetails == null ? "" : userDetails.getUsername();
    }

    private static Map<String, String> deleted(String resource) {
        Map<String, String> response = new LinkedHashMap<>();
        response.put("deleted", "true");
        response.put("resource", resource);
        return response;
    }
}



