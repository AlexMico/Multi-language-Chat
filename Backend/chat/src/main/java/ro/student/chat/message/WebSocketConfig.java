package ro.student.chat.message;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.*;
import org.springframework.messaging.simp.config.*;
import org.springframework.messaging.simp.stomp.*;
import org.springframework.messaging.support.*;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.socket.config.annotation.*;
import ro.student.chat.room.*;
import org.springframework.messaging.Message;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final JwtDecoder jwt;
    private final RoomMemberRepository members;

    WebSocketConfig(JwtDecoder jwt, RoomMemberRepository members) {
        this.jwt = jwt;
        this.members = members;
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOrigins("http://localhost:4200", "http://localhost:8080");
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                var stomp = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (stomp == null || stomp.getCommand() == null) return message;
                var command = stomp.getCommand();
                if (command == StompCommand.CONNECT || command == StompCommand.STOMP) {
                    String auth = stomp.getFirstNativeHeader("Authorization");
                    if (auth == null || !auth.startsWith("Bearer "))
                        throw new IllegalArgumentException("Lipseste tokenul");
                    String userId = jwt.decode(auth.substring(7)).getSubject();
                    stomp.setUser(() -> userId);
                } else if (command == StompCommand.SEND) {
                    String to = stomp.getDestination();
                    if (stomp.getUser() == null || to == null || !to.startsWith("/app/"))
                        throw new IllegalArgumentException("Interzis");
                } else if (command == StompCommand.SUBSCRIBE) {
                    String to = stomp.getDestination();
                    if (stomp.getUser() == null || to == null || !to.matches("/topic/rooms/\\d{1,18}")
                            || !members.existsById(new RoomMemberId(
                                    Long.valueOf(to.substring("/topic/rooms/".length())),
                                    Long.valueOf(stomp.getUser().getName()))))
                        throw new IllegalArgumentException("Interzis");
                }
                return message;
            }
        });
    }
}