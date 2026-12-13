package com.gmu.university.repository;

import com.gmu.university.entity.TimetableEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TimetableEntryRepository extends JpaRepository<TimetableEntry, Long> {
    List<TimetableEntry> findBySemesterAndAcademicYearOrderByDayOfWeekAscStartTimeAsc(int semester, String academicYear);
    List<TimetableEntry> findByFacultyIdOrderByDayOfWeekAscStartTimeAsc(Long facultyId);
    List<TimetableEntry> findByCourseIdOrderByDayOfWeekAscStartTimeAsc(Long courseId);
}
