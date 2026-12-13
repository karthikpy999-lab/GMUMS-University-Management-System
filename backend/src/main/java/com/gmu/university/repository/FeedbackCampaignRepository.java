package com.gmu.university.repository;

import com.gmu.university.entity.FeedbackCampaign;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FeedbackCampaignRepository extends JpaRepository<FeedbackCampaign, Long> {
    List<FeedbackCampaign> findAllByOrderByCreatedAtDesc();
}
