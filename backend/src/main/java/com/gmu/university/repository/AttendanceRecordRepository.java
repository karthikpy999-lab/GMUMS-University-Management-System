package com.gmu.university.repository;

import com.gmu.university.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, Long> {
    Optional<AttendanceRecord> findByStudentIdAndCourseIdAndAttendanceDate(Long studentId, Long courseId, LocalDate date);
    List<AttendanceRecord> findByStudentId(Long studentId);
    List<AttendanceRecord> findByStudentIdAndCourseId(Long studentId, Long courseId);
    List<AttendanceRecord> findByCourseIdAndAttendanceDateBetween(Long courseId, LocalDate from, LocalDate to);
    List<AttendanceRecord> findByMarkedById(Long markedById);
}
