package com.example.demo.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.TestQuestion;

public interface TestQuestionRepository extends JpaRepository<TestQuestion, Long> {

    List<TestQuestion> findByCategoryAndActiveTrue(String category);

    long countByCategoryAndActiveTrue(String category);

    List<TestQuestion> findByIdIn(Collection<Long> ids);
}