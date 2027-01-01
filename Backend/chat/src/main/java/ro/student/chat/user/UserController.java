package ro.student.chat.user;

import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
public class UserController {
    record UserView(Long id, String name) {}
    private final UserRepository users;

    UserController(UserRepository users) { this.users = users; }

    @GetMapping("/api/users")
    List<UserView> list(@AuthenticationPrincipal Jwt jwt) {
        Long me = Long.valueOf(jwt.getSubject());
        return users.findAll().stream()
                .filter(u -> !u.getId().equals(me))
                .map(u -> new UserView(u.getId(), u.getDisplayName()))
                .toList();
    }
}