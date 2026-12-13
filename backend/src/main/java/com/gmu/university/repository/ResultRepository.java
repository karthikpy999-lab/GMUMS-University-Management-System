package com.gmu.university.repository;

import com.gmu.university.entity.Result;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResultRepository extends JpaRepository<Result, Long> {
    boolean existsByStudentIdAndExaminationId(Long studentId, Long examinationId);
    Optional<Result> findByStudentIdAndExaminationId(Long studentId, Long examinationId);
    List<Result> findByStudentId(Long studentId);
    List<Result> findByCourseId(Long courseId);
    List<Result> findByExaminationId(Long examinationId);
    List<Result> findByStudentIdAndCourseId(Long studentId, Long courseId);
}
