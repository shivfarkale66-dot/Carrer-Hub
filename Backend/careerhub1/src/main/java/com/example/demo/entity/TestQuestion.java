package com.example.demo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// One multiple-choice question of the online skill tests (JAVA, PYTHON, CPP, SQL).
@Entity
@Table(name = "test_questions")
public class TestQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String category;

    @Column(length = 10)
    private String difficulty = "EASY";

    @Column(name = "question_text", nullable = false, length = 1000)
    private String questionText;

    @Column(length = 400) private String optionA;
    @Column(length = 400) private String optionB;
    @Column(length = 400) private String optionC;
    @Column(length = 400) private String optionD;

    private int correctIndex; // 0 = A, 1 = B, 2 = C, 3 = D

    @Column(length = 800)
    private String explanation;

    private boolean active = true;

    public static TestQuestion of(String category, String difficulty, String text,
                                  String a, String b, String c, String d, int correct, String why) {
        TestQuestion q = new TestQuestion();
        q.category = category;
        q.difficulty = difficulty;
        q.questionText = text;
        q.optionA = a;
        q.optionB = b;
        q.optionC = c;
        q.optionD = d;
        q.correctIndex = correct;
        q.explanation = why;
        return q;
    }

    public Long getId() { return id; }
    public String getCategory() { return category; }
    public String getDifficulty() { return difficulty; }
    public String getQuestionText() { return questionText; }
    public String getOptionA() { return optionA; }
    public String getOptionB() { return optionB; }
    public String getOptionC() { return optionC; }
    public String getOptionD() { return optionD; }
    public int getCorrectIndex() { return correctIndex; }
    public String getExplanation() { return explanation; }
    public boolean isActive() { return active; }
}