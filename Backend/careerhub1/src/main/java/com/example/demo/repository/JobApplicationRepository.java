package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.JobApplication;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {

    boolean existsByUserIdAndJobId(Long userId, Long jobId);

    // NEW: a cancelled application does not block applying again
    boolean existsByUserIdAndJobIdAndStatusNot(Long userId, Long jobId, String status);

    // NEW: used before deleting a job
    boolean existsByJobId(Long jobId);

    List<JobApplication> findByUserIdOrderByAppliedAtDesc(Long userId);

    // NEW: admin list
    List<JobApplication> findAllByOrderByAppliedAtDesc();
}