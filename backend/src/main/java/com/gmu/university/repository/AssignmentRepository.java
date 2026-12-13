package com.gmu.university.repository;

import com.gmu.university.entity.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findByCourseIdOrderByDueDateAsc(Long courseId);
    List<Assignment> findByCreatedByIdOrderByDueDateAsc(Long createdById);
    List<Assignment> findByDueDateBeforeOrderByDueDateAsc(LocalDateTime dateTime);
}
