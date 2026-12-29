package ro.student.chat.room;

import java.io.Serializable;

public record RoomMemberId(Long roomId, Long userId) implements Serializable {}