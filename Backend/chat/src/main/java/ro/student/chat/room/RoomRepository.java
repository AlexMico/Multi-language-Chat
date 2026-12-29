package ro.student.chat.room;

import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface RoomRepository extends JpaRepository<Room, Long> {
    Optional<Room> findByDirectKey(String directKey);

    @Query("select r from Room r where r.type = 'PUBLIC' or r.id in " +
           "(select m.roomId from RoomMember m where m.userId = :userId)")
    List<Room> findVisible(@Param("userId") Long userId);
}