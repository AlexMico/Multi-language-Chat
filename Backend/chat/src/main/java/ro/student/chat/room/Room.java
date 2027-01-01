package ro.student.chat.room;

import jakarta.persistence.*;

@Entity
@Table(name = "rooms")
public class Room {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 120)
    private String name;

    @Column(nullable = false, length = 20)
    private String type;

    @Column(name = "created_by", nullable = false)
    private Long createdBy;

    @Column(name = "direct_key", length = 40)
    private String directKey;

    protected Room() {}

    public Room(String name, String type, Long createdBy, String directKey) {
        this.name = name;
        this.type = type;
        this.createdBy = createdBy;
        this.directKey = directKey;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getType() { return type; }
    public String getDirectKey() { return directKey; }
}