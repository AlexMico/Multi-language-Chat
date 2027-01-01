package ro.student.chat.user;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    interface MemberName { Long getId(); String getName(); }

    @Query("select u.id as id, u.displayName as name from User u where u.id in " +
           "(select m.userId from RoomMember m where m.roomId = :roomId)")
    List<MemberName> findRoomMembers(@Param("roomId") Long roomId);
}