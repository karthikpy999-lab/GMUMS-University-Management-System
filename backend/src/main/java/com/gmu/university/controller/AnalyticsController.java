package com.gmu.university.controller;

import com.gmu.university.dto.ApiResponse;
import com.gmu.university.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/api/student/analytics")
    @PreAuthorize("hasAnyRole('STUDENT','FACULTY','ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> studentAnalytics(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) Long studentId) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.studentAnalytics(userDetails.getUsername(), studentId)));
    }

    @GetMapping("/api/faculty/analytics")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> facultyAnalytics(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam(required = false) Long facultyId) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.facultyAnalytics(userDetails.getUsername(), facultyId)));
    }

    @GetMapping("/api/admin/analytics")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> adminAnalytics() {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.adminAnalytics()));
    }
}
