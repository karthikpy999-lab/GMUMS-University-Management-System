package com.gmu.university.repository;

import com.gmu.university.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    List<Feedback> findBySubmitterUserIdOrderByCreatedAtDesc(Long submitterUserId);
    List<Feedback> findByStatusIgnoreCaseOrderByCreatedAtDesc(String status);
    List<Feedback> findByCategoryIgnoreCaseOrderByCreatedAtDesc(String category);
}
