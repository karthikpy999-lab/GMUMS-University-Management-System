package com.gmu.university.repository;

import com.gmu.university.entity.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    List<Announcement> findByActiveTrueOrderByPublishedAtDesc();
    List<Announcement> findByTargetRoleIgnoreCaseOrTargetRoleIgnoreCase(String targetRole, String all);
    List<Announcement> findByCategoryIgnoreCase(String category);
}
