CREATE TABLE users (
  id BIGINT IDENTITY PRIMARY KEY,
  email NVARCHAR(255) NOT NULL UNIQUE,
  password_hash NVARCHAR(100) NOT NULL,
  display_name NVARCHAR(80) NOT NULL,
  role NVARCHAR(20) NOT NULL DEFAULT 'STUDENT',
  preferred_language NVARCHAR(8) NOT NULL DEFAULT 'ro',
  created_at DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
);

CREATE TABLE rooms (
  id BIGINT IDENTITY PRIMARY KEY,
  name NVARCHAR(120),
  type NVARCHAR(20) NOT NULL,
  created_by BIGINT NOT NULL REFERENCES users(id),
  direct_key NVARCHAR(40),
  created_at DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
);

CREATE UNIQUE INDEX ux_rooms_direct_key ON rooms(direct_key)
  WHERE direct_key IS NOT NULL;

CREATE TABLE room_members (
  room_id BIGINT NOT NULL REFERENCES rooms(id),
  user_id BIGINT NOT NULL REFERENCES users(id),
  member_role NVARCHAR(20) NOT NULL DEFAULT 'MEMBER',
  joined_at DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE messages (
  id BIGINT IDENTITY PRIMARY KEY,
  room_id BIGINT NOT NULL REFERENCES rooms(id),
  sender_id BIGINT NOT NULL REFERENCES users(id),
  original_text NVARCHAR(2000) NOT NULL,
  original_language NVARCHAR(8) NOT NULL,
  created_at DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET()
);

CREATE INDEX idx_messages_room ON messages (room_id, id DESC);
CREATE INDEX idx_members_user ON room_members (user_id);