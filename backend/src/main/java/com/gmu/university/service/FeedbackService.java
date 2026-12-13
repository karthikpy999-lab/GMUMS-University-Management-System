package com.gmu.university.service;

import com.gmu.university.dto.FeedbackDtos;
import com.gmu.university.entity.Feedback;
import com.gmu.university.entity.User;
import com.gmu.university.exception.ResourceNotFoundException;
import com.gmu.university.repository.FeedbackRepository;
import com.gmu.university.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final UserRepository userRepository;

    public FeedbackService(FeedbackRepository feedbackRepository, UserRepository userRepository) {
        this.feedbackRepository = feedbackRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public Map<String, Object> create(String email, FeedbackDtos.FeedbackRequest request) {
        User submitter = requireUser(email);
        String category = requireText(request.category(), "Category", 40);
        String subject = requireText(request.subject(), "Subject", 200);
        String message = requireText(request.message(), "Message", 3000);
        if (request.rating() == null || request.rating() < 1 || request.rating() > 5) {
            throw new IllegalArgumentException("Rating must be between 1 and 5");
        }

        boolean anonymous = Boolean.TRUE.equals(request.anonymous());
        Feedback feedback = new Feedback();
        feedback.setSubmitterUser(anonymous ? null : submitter);
        feedback.setSubmitterRole(anonymous ? null : submitter.getRole().name().toLowerCase(Locale.ROOT));
        feedback.setSubmitterName(anonymous ? null : submitter.getFullName());
        feedback.setCategory(capitalize(category));
        feedback.setSubject(subject);
        feedback.setMessage(message);
        feedback.setRating(request.rating());
        feedback.setAnonymous(anonymous);
        feedback.setStatus("OPEN");
        return toMap(feedbackRepository.save(feedback));
    }

    public List<Map<String, Object>> mine(String email) {
        User user = requireUser(email);
        return feedbackRepository.findBySubmitterUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(this::toMap)
                .toList();
    }

    public List<Map<String, Object>> listForAdmin(String status, String category) {
        String normalizedStatus = trimToNull(status);
        String normalizedCategory = trimToNull(category);
        return feedbackRepository.findAll().stream()
                .filter(item -> normalizedStatus == null || item.getStatus().equalsIgnoreCase(normalizedStatus))
                .filter(item -> normalizedCategory == null || item.getCategory().equalsIgnoreCase(normalizedCategory))
                .sorted((left, right) -> {
                    if (right.getCreatedAt() == null) return -1;
                    if (left.getCreatedAt() == null) return 1;
                    return right.getCreatedAt().compareTo(left.getCreatedAt());
                })
                .map(this::toMap)
                .toList();
    }

    public Map<String, Object> facultySummary() {
        List<Feedback> feedback = feedbackRepository.findAll();
        Map<String, Long> byCategory = new LinkedHashMap<>();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        long open = 0;
        long anonymous = 0;
        double ratingTotal = 0;
        for (Feedback item : feedback) {
            byCategory.merge(item.getCategory(), 1L, Long::sum);
            byStatus.merge(item.getStatus(), 1L, Long::sum);
            if ("OPEN".equalsIgnoreCase(item.getStatus())) open++;
            if (item.isAnonymous()) anonymous++;
            ratingTotal += item.getRating();
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", feedback.size());
        result.put("open", open);
        result.put("anonymous", anonymous);
        result.put("averageRating", feedback.isEmpty() ? 0 : round(ratingTotal / feedback.size()));
        result.put("byCategory", byCategory);
        result.put("byStatus", byStatus);
        return result;
    }

    @Transactional
    public Map<String, Object> respond(String email, Long id, FeedbackDtos.FeedbackUpdateRequest request) {
        User admin = requireUser(email);
        Feedback feedback = feedbackRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Feedback not found"));
        String status = requireText(request.status(), "Status", 20).toUpperCase(Locale.ROOT);
        if (!List.of("OPEN", "IN_REVIEW", "RESOLVED").contains(status)) {
            throw new IllegalArgumentException("Status must be OPEN, IN_REVIEW or RESOLVED");
        }
        feedback.setStatus(status);
        feedback.setResponse(trimToNull(request.response()));
        feedback.setRespondedBy(admin);
        feedback.setRespondedAt(LocalDateTime.now());
        return toMap(feedbackRepository.save(feedback));
    }

    private User requireUser(String email) {
        return userRepository.findByEmail(email.toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ResourceNotFoundException("No account found for " + email));
    }

    private Map<String, Object> toMap(Feedback feedback) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", feedback.getId());
        map.put("category", feedback.getCategory());
        map.put("subject", feedback.getSubject());
        map.put("message", feedback.getMessage());
        map.put("rating", feedback.getRating());
        map.put("anonymous", feedback.isAnonymous());
        map.put("submitterName", feedback.isAnonymous() ? "Anonymous" : feedback.getSubmitterName());
        map.put("submitterRole", feedback.isAnonymous() ? null : feedback.getSubmitterRole());
        map.put("submitterEmail", feedback.isAnonymous() || feedback.getSubmitterUser() == null
                ? null : feedback.getSubmitterUser().getEmail());
        map.put("status", feedback.getStatus());
        map.put("response", feedback.getResponse());
        map.put("respondedAt", feedback.getRespondedAt());
        map.put("createdAt", feedback.getCreatedAt());
        return map;
    }

    private String requireText(String value, String label, int maxLength) {
        String trimmed = trimToNull(value);
        if (trimmed == null) {
            throw new IllegalArgumentException(label + " is required");
        }
        if (trimmed.length() > maxLength) {
            throw new IllegalArgumentException(label + " must not exceed " + maxLength + " characters");
        }
        return trimmed;
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String capitalize(String value) {
        return value.substring(0, 1).toUpperCase(Locale.ROOT) + value.substring(1);
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
