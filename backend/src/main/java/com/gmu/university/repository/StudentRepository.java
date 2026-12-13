package com.gmu.university.repository;

import com.gmu.university.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
    boolean existsByUsn(String usn);
    boolean existsByEmailIgnoreCase(String email);
    Optional<Student> findByUsn(String usn);
    Optional<Student> findByUsnIgnoreCase(String usn);
    Optional<Student> findByEmailIgnoreCase(String email);
    List<Student> findByDepartmentId(Long departmentId);
    List<Student> findBySemester(int semester);
    List<Student> findByStatusIgnoreCase(String status);
    List<Student> findByFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseOrUsnContainingIgnoreCaseOrEmailContainingIgnoreCase(
            String firstName, String lastName, String usn, String email);
}
