package com.example.demo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.example.demo.entity.ChatMessage;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    // the file text is NOT in this table (see ChatFile), so this list stays small
    List<ChatMessage> findByUserIdOrderByIdAsc(Long userId);
    List<ChatMessage> findByUserIdAndCompanyIdOrderByIdAsc(Long userId, Long companyId);
    // recruiter inbox: every conversation
    List<ChatMessage> findAllByOrderByIdAsc();

    // candidate side: company messages not opened yet (old rows have NULL and count as read)
    @Query("select count(m) from ChatMessage m where m.user.id = :userId and m.sender = 'THEM' and m.userRead = false")
    long countUnreadMessages(@Param("userId") Long userId);

    @Query("select count(distinct m.company.id) from ChatMessage m where m.user.id = :userId and m.sender = 'THEM' and m.userRead = false")
    long countUnreadChats(@Param("userId") Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ChatMessage m set m.userRead = true where m.user.id = :userId and m.company.id = :companyId and m.sender = 'THEM' and m.userRead = false")
    int markRead(@Param("userId") Long userId, @Param("companyId") Long companyId);
}