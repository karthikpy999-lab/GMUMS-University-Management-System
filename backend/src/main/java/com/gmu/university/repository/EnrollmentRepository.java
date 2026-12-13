package com.gmu.university.repository;

import com.gmu.university.entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    boolean existsByStudentIdAndCourseId(Long studentId, Long courseId);
    boolean existsByStudentIdAndCourseIdAndAcademicYearAndSemester(
            Long studentId, Long courseId, String academicYear, int semester);
    Optional<Enrollment> findByStudentIdAndCourseIdAndAcademicYearAndSemester(
            Long studentId, Long courseId, String academicYear, int semester);
    List<Enrollment> findByStudentId(Long studentId);
    List<Enrollment> findByCourseId(Long courseId);
    List<Enrollment> findByStudentIdAndSemester(Long studentId, int semester);
    List<Enrollment> findByStatusIgnoreCase(String status);
}
