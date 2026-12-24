package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.TestAttempt;

public interface TestAttemptRepository extends JpaRepository<TestAttempt, Long> {

    List<TestAttempt> findByUserIdOrderByIdDesc(Long userId);

    Optional<TestAttempt> findByIdAndUserId(Long id, Long userId);

    Optional<TestAttempt> findFirstByUserIdAndCategoryAndStatusOrderByIdDesc(Long userId, String category, String status);
}