CREATE TABLE IF NOT EXISTS users(
 id SERIAL PRIMARY KEY,
 login TEXT NOT NULL,
 name TEXT NOT NULL,
 role TEXT CHECK(role IN ('admin','leader','student')),
 password TEXT NOT NULL,
 mobile TEXT DEFAULT '',
 active INTEGER DEFAULT 1,
 device TEXT UNIQUE,
 browser TEXT,
 start TEXT DEFAULT '',
 "end" TEXT DEFAULT '',
 groups TEXT DEFAULT '{}',
 created BIGINT
);
CREATE UNIQUE INDEX IF NOT EXISTS users_login_ci ON users(LOWER(login));

CREATE TABLE IF NOT EXISTS auth(
 token TEXT PRIMARY KEY,
 user_id INTEGER REFERENCES users(id),
 expires BIGINT
);

CREATE TABLE IF NOT EXISTS attempts(
 ip TEXT,
 login TEXT,
 ts BIGINT
);

CREATE TABLE IF NOT EXISTS days(
 day TEXT,
 student INTEGER REFERENCES users(id),
 before INTEGER,
 after INTEGER,
 finished INTEGER DEFAULT 0,
 PRIMARY KEY(day,student)
);

CREATE TABLE IF NOT EXISTS sessions(
 id SERIAL PRIMARY KEY,
 team TEXT CHECK(team IN ('art','fashion')),
 day TEXT,
 period TEXT CHECK(period IN ('before','after')),
 deadline BIGINT,
 ttl INTEGER,
 state TEXT,
 generation INTEGER DEFAULT 1,
 name TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS scans(
 id SERIAL PRIMARY KEY,
 ts BIGINT,
 session_id INTEGER,
 user_id INTEGER,
 device TEXT,
 ip TEXT,
 os TEXT,
 browser TEXT,
 latitude DOUBLE PRECISION,
 longitude DOUBLE PRECISION,
 result TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS unique_scan ON scans(session_id,user_id) WHERE result='Present';

CREATE TABLE IF NOT EXISTS events(
 id SERIAL PRIMARY KEY,
 ts BIGINT,
 actor INTEGER,
 session_id INTEGER,
 student INTEGER,
 kind TEXT,
 detail TEXT,
 ip TEXT
);

CREATE TABLE IF NOT EXISTS tasks(
 id SERIAL PRIMARY KEY,
 title TEXT,
 description TEXT,
 team TEXT CHECK(team IN ('art','fashion','all')),
 priority TEXT,
 start TEXT,
 deadline TEXT,
 assigned TEXT,
 status TEXT,
 reference INTEGER,
 deleted INTEGER DEFAULT 0,
 version INTEGER DEFAULT 1,
 fashion_team_id INTEGER
);

CREATE TABLE IF NOT EXISTS work(
 id SERIAL PRIMARY KEY,
 task INTEGER REFERENCES tasks(id),
 student INTEGER REFERENCES users(id),
 actor INTEGER REFERENCES users(id),
 status TEXT,
 notes TEXT,
 attachment INTEGER,
 ts BIGINT,
 version INTEGER
);
CREATE INDEX IF NOT EXISTS work_task ON work(task,version,student);

CREATE TABLE IF NOT EXISTS files(
 id SERIAL PRIMARY KEY,
 name TEXT,
 content BYTEA
);

CREATE INDEX IF NOT EXISTS network ON scans(session_id,ip);
CREATE INDEX IF NOT EXISTS days_student ON days(student,day);

CREATE TABLE IF NOT EXISTS id_login(
 student INTEGER PRIMARY KEY REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS roster_ids(
 student INTEGER PRIMARY KEY REFERENCES users(id),
 enrollment TEXT NOT NULL,
 primary_student INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS device_requests(
 student INTEGER PRIMARY KEY REFERENCES users(id),
 device TEXT,
 browser TEXT,
 ts BIGINT
);

CREATE TABLE IF NOT EXISTS updates(
 id SERIAL PRIMARY KEY,
 team TEXT CHECK(team IN ('art','fashion')),
 author INTEGER REFERENCES users(id),
 notes TEXT,
 ts BIGINT
);

CREATE TABLE IF NOT EXISTS tickets(
 id TEXT PRIMARY KEY,
 session_id INTEGER REFERENCES sessions(id),
 device TEXT NOT NULL,
 deadline BIGINT NOT NULL,
 used INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS session_marks(
 session_id INTEGER REFERENCES sessions(id),
 student INTEGER REFERENCES users(id),
 present INTEGER NOT NULL,
 PRIMARY KEY(session_id,student)
);

CREATE TABLE IF NOT EXISTS fashion_teams(
 id INTEGER PRIMARY KEY,
 name TEXT NOT NULL,
 leader_id INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS fashion_team_members(
 team_id INTEGER REFERENCES fashion_teams(id),
 student_id INTEGER REFERENCES users(id),
 PRIMARY KEY(team_id,student_id)
);
