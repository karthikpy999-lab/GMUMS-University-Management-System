package com.gmu.university.repository;

import com.gmu.university.entity.Course;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {
    boolean existsByCodeIgnoreCase(String code);
    List<Course> findByDepartmentId(Long departmentId);
    List<Course> findByFacultyId(Long facultyId);
    List<Course> findBySemester(int semester);
    List<Course> findByNameContainingIgnoreCaseOrCodeContainingIgnoreCase(String name, String code);
}
