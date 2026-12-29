package ro.student.chat.message;

import java.time.OffsetDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "messages")
public class Message {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "room_id", nullable = false)
    private Long roomId;
    @Column(name = "sender_id", nullable = false)
    private Long senderId;
    @Column(name = "original_text", nullable = false, length = 2000)
    private String originalText;
    @Column(name = "original_language", nullable = false, length = 8)
    private String originalLanguage;
    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    protected Message() {}

    public Message(Long roomId, Long senderId, String text, String language) {
        this.roomId = roomId;
        this.senderId = senderId;
        this.originalText = text;
        this.originalLanguage = language;
    }

    public Long getId() { return id; }
    public Long getRoomId() { return roomId; }
    public Long getSenderId() { return senderId; }
    public String getOriginalText() { return originalText; }
    public String getOriginalLanguage() { return originalLanguage; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}