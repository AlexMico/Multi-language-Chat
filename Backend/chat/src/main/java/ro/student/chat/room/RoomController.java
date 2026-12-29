package ro.student.chat.room;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ro.student.chat.user.UserRepository;

@RestController
@RequestMapping("/api/rooms")
public class RoomController {

    record CreateRoom(@NotBlank @Size(max = 120) String name,
                      @NotBlank @Pattern(regexp = "PUBLIC|GROUP") String type,
                      List<Long> memberIds) {}

    private final RoomRepository rooms;
    private final RoomMemberRepository members;
    private final UserRepository users;

    RoomController(RoomRepository rooms, RoomMemberRepository members, UserRepository users) {
        this.rooms = rooms;
        this.members = members;
        this.users = users;
    }

    @GetMapping
    List<Room> list(@AuthenticationPrincipal Jwt jwt) {
        return rooms.findVisible(me(jwt));
    }

    @PostMapping
    @Transactional
    Room create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateRoom r) {
        Long me = me(jwt);
        Room room = rooms.save(new Room(r.name(), r.type(), me, null));
        members.save(new RoomMember(room.getId(), me, "OWNER"));
        if (r.memberIds() != null) {
            for (Long id : r.memberIds()) {
                if (!id.equals(me)) addMember(room.getId(), id);
            }
        }
        return room;
    }

    @PostMapping("/{id}/join")
    @Transactional
    void join(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        rooms.findById(id)
             .filter(room -> room.getType().equals("PUBLIC"))
             .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        addMember(id, me(jwt));
    }

    @PostMapping("/direct/{userId}")
    @Transactional
    Room direct(@AuthenticationPrincipal Jwt jwt, @PathVariable Long userId) {
        Long me = me(jwt);
        if (me.equals(userId) || !users.existsById(userId))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        String key = Math.min(me, userId) + ":" + Math.max(me, userId);
        return rooms.findByDirectKey(key).orElseGet(() -> {
            Room room = rooms.save(new Room(null, "DIRECT", me, key));
            addMember(room.getId(), me);
            addMember(room.getId(), userId);
            return room;
        });
    }

    private void addMember(Long roomId, Long userId) {
        if (!users.existsById(userId))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User inexistent");
        if (!members.existsById(new RoomMemberId(roomId, userId)))
            members.save(new RoomMember(roomId, userId, "MEMBER"));
    }

    private Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }
}