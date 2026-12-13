package com.gmu.university.repository;

import com.gmu.university.entity.Examination;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ExaminationRepository extends JpaRepository<Examination, Long> {
    List<Examination> findByCourseIdOrderByExamDateAsc(Long courseId);
    List<Examination> findByExamDateBetweenOrderByExamDateAsc(LocalDate from, LocalDate to);
    List<Examination> findByExamTypeIgnoreCase(String examType);
}
