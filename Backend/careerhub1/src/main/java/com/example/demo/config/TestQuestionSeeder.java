package com.example.demo.config;

import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.example.demo.entity.TestQuestion;
import com.example.demo.repository.TestQuestionRepository;

// On start-up, fills the question bank for every test that has no questions yet.
@Component
public class TestQuestionSeeder implements CommandLineRunner {

    private static final List<String> CATEGORIES = List.of("JAVA", "PYTHON", "CPP", "SQL");

    private final TestQuestionRepository questions;

    public TestQuestionSeeder(TestQuestionRepository questions) {
        this.questions = questions;
    }

    @Override
    public void run(String... args) {
        for (String category : CATEGORIES) {
            if (questions.countByCategoryAndActiveTrue(category) == 0) {
                List<TestQuestion> bank = TestBank.forCategory(category);
                questions.saveAll(bank);
            }
        }
    }
}