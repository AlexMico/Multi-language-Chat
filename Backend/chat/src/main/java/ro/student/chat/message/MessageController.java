package ro.student.chat.message;

import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ro.student.chat.room.*;
import ro.student.chat.user.UserRepository;

@RestController
public class MessageController {
    record NewMessage(String text) {}

    private final MessageRepository messages;
    private final RoomMemberRepository members;
    private final UserRepository users;
    private final SimpMessagingTemplate broker;

    MessageController(MessageRepository messages, RoomMemberRepository members,
                      UserRepository users, SimpMessagingTemplate broker) {
        this.messages = messages;
        this.members = members;
        this.users = users;
        this.broker = broker;
    }

    @MessageMapping("/rooms/{id}/send")
    void send(@DestinationVariable("id") Long roomId, NewMessage m, Principal principal) {
        Long me = Long.valueOf(principal.getName());
        if (!members.existsById(new RoomMemberId(roomId, me))) return;
        if (m.text() == null || m.text().isBlank() || m.text().length() > 2000) return;
        String language = users.findById(me).orElseThrow().getPreferredLanguage();
        Message saved = messages.save(new Message(roomId, me, m.text(), language));
        broker.convertAndSend("/topic/rooms/" + roomId, saved);
    }

    @GetMapping("/api/rooms/{id}/messages")
    List<Message> history(@AuthenticationPrincipal Jwt jwt, @PathVariable("id") Long roomId,
                          @RequestParam(name = "before", defaultValue = "9223372036854775807") Long before) {
        Long me = Long.valueOf(jwt.getSubject());
        if (!members.existsById(new RoomMemberId(roomId, me)))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return messages.findTop30ByRoomIdAndIdLessThanOrderByIdDesc(roomId, before);
    }

    @GetMapping("/api/rooms/{id}/members")
    List<UserRepository.MemberName> memberNames(@AuthenticationPrincipal Jwt jwt,
                                                @PathVariable("id") Long roomId) {
        if (!members.existsById(new RoomMemberId(roomId, Long.valueOf(jwt.getSubject()))))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return users.findRoomMembers(roomId);
    }
}