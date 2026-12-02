package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.ChatMessage;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    // the file text is NOT in this table (see ChatFile), so this list stays small
    List<ChatMessage> findByUserIdOrderByIdAsc(Long userId);
    List<ChatMessage> findByUserIdAndCompanyIdOrderByIdAsc(Long userId, Long companyId);
    // recruiter inbox: every conversation
    List<ChatMessage> findAllByOrderByIdAsc();
}