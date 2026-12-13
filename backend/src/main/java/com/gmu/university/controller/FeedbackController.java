package com.gmu.university.controller;

import com.gmu.university.dto.ApiResponse;
import com.gmu.university.dto.FeedbackDtos;
import com.gmu.university.service.FeedbackService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @PostMapping("/api/feedback")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Map<String, Object>>> submitFeedback(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody FeedbackDtos.FeedbackRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Feedback submitted", feedbackService.create(userDetails.getUsername(), request)));
    }

    @GetMapping("/api/feedback/mine")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> myFeedback(
            @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(ApiResponse.ok(feedbackService.mine(userDetails.getUsername())));
    }

    @GetMapping("/api/faculty/feedback/summary")
    @PreAuthorize("hasAnyRole('FACULTY','ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> facultyFeedbackSummary() {
        return ResponseEntity.ok(ApiResponse.ok(feedbackService.facultySummary()));
    }

    @GetMapping("/api/admin/feedback")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listFeedback(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category) {
        return ResponseEntity.ok(ApiResponse.ok(feedbackService.listForAdmin(status, category)));
    }

    @PutMapping("/api/admin/feedback/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> respondToFeedback(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody FeedbackDtos.FeedbackUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Feedback updated", feedbackService.respond(userDetails.getUsername(), id, request)));
    }
}
