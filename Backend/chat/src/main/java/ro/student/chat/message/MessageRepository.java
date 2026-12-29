package ro.student.chat.message;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MessageRepository extends JpaRepository<Message, Long> {
    List<Message> findTop30ByRoomIdAndIdLessThanOrderByIdDesc(Long roomId, Long before);
}