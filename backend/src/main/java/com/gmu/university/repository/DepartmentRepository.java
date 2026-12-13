package com.gmu.university.repository;

import com.gmu.university.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    boolean existsByCodeIgnoreCase(String code);
    boolean existsByNameIgnoreCase(String name);
    List<Department> findByNameContainingIgnoreCaseOrCodeContainingIgnoreCase(String name, String code);
}
