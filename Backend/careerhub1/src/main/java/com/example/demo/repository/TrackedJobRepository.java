package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.TrackedJob;

public interface TrackedJobRepository extends JpaRepository<TrackedJob, Long> {

    List<TrackedJob> findByUserIdOrderByUpdatedAtDesc(Long userId);

    Optional<TrackedJob> findByUserIdAndExternalId(Long userId, String externalId);

    Optional<TrackedJob> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);
}