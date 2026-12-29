package ro.student.chat.room;

import jakarta.persistence.*;

@Entity
@Table(name = "room_members")
@IdClass(RoomMemberId.class)
public class RoomMember {
    @Id @Column(name = "room_id")
    private Long roomId;

    @Id @Column(name = "user_id")
    private Long userId;

    @Column(name = "member_role", nullable = false, length = 20)
    private String memberRole;

    protected RoomMember() {}

    public RoomMember(Long roomId, Long userId, String memberRole) {
        this.roomId = roomId;
        this.userId = userId;
        this.memberRole = memberRole;
    }
}