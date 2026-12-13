package com.gmu.university.repository;

import com.gmu.university.entity.Faculty;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FacultyRepository extends JpaRepository<Faculty, Long> {
    boolean existsByEmployeeId(String employeeId);
    boolean existsByEmailIgnoreCase(String email);
    Optional<Faculty> findByEmployeeIdIgnoreCase(String employeeId);
    Optional<Faculty> findByEmailIgnoreCase(String email);
    List<Faculty> findByDepartmentId(Long departmentId);
    List<Faculty> findByFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
            String firstName, String lastName, String email);
}
