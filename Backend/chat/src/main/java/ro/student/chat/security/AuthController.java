package ro.student.chat.security;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ro.student.chat.user.User;
import ro.student.chat.user.UserRepository;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    record RegisterRequest(@NotBlank @Email String email,
                           @NotBlank @Size(min = 8, max = 72) String password,
                           @NotBlank @Size(max = 80) String displayName,
                           @NotBlank @Pattern(regexp = "ro|en|fr|de") String preferredLanguage) {}
    record LoginRequest(@NotBlank String email, @NotBlank String password) {}
    record TokenResponse(String token) {}

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwt;

    AuthController(UserRepository users, PasswordEncoder passwords, JwtEncoder jwt) {
        this.users = users;
        this.passwords = passwords;
        this.jwt = jwt;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    TokenResponse register(@Valid @RequestBody RegisterRequest r) {
        String email = r.email().toLowerCase();
        if (users.existsByEmail(email))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email deja folosit");
        User user = users.save(new User(email, passwords.encode(r.password()),
                r.displayName(), r.preferredLanguage()));
        return token(user);
    }

    @PostMapping("/login")
    TokenResponse login(@Valid @RequestBody LoginRequest r) {
        User user = users.findByEmail(r.email().toLowerCase())
                .filter(u -> passwords.matches(r.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return token(user);
    }

    private TokenResponse token(User user) {
        Instant now = Instant.now();
        var claims = JwtClaimsSet.builder()
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(8, ChronoUnit.HOURS))
                .build();
        var header = JwsHeader.with(MacAlgorithm.HS256).build();
        return new TokenResponse(jwt.encode(JwtEncoderParameters.from(header, claims)).getTokenValue());
    }
}