package com.gmu.university.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDateTime;

public final class FeedbackDtos {

    private FeedbackDtos() {
    }

    public record FeedbackRequest(
            Long campaignId,
            @NotBlank(message = "Category is required") @Size(max = 60, message = "Category must not exceed 60 characters") String category,
            @NotBlank(message = "Subject is required") @Size(max = 200, message = "Subject must not exceed 200 characters") String subject,
            @NotBlank(message = "Message is required") @Size(max = 3000, message = "Message must not exceed 3000 characters") String message,
            @NotNull(message = "Rating is required") @Min(value = 1, message = "Rating must be between 1 and 5") @Max(value = 5, message = "Rating must be between 1 and 5") Integer rating,
            boolean anonymous) {
    }

    public record FeedbackUpdateRequest(
            @NotBlank(message = "Status is required") @Size(max = 20, message = "Status must not exceed 20 characters") String status,
            @Size(max = 2000, message = "Response must not exceed 2000 characters") String response) {
    }

    public record CampaignRequest(
            @NotBlank(message = "Title is required") @Size(max = 200) String title,
            @Size(max = 1000) String description,
            @Size(max = 2000) String instructions,
            @NotBlank(message = "Category is required") @Size(max = 60) String category,
            @NotBlank(message = "Target role is required") String targetRole,
            Long departmentId,
            Long courseId,
            Long facultyId,
            LocalDateTime startAt,
            LocalDateTime closeAt,
            Boolean anonymous,
            Boolean responseRequired,
            Boolean allowMultipleResponses,
            @Size(max = 20) String status
    ) {}

    public record CampaignStatusRequest(@NotBlank String status) {}
}
