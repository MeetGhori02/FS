CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
 role TEXT CHECK(role IN ('admin','leader','student')), password TEXT NOT NULL,
 mobile TEXT DEFAULT '',active INTEGER DEFAULT 1,device TEXT UNIQUE,browser TEXT,
 start TEXT DEFAULT '',end TEXT DEFAULT '',groups TEXT DEFAULT '{}',created INTEGER);
CREATE TABLE IF NOT EXISTS auth(token TEXT PRIMARY KEY,user_id INTEGER REFERENCES users,expires INTEGER);
CREATE TABLE IF NOT EXISTS attempts(ip TEXT,login TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS days(day TEXT, student INTEGER REFERENCES users, before INTEGER, after INTEGER,
 finished INTEGER DEFAULT 0, PRIMARY KEY(day,student));
CREATE TABLE IF NOT EXISTS sessions(id INTEGER PRIMARY KEY,team TEXT CHECK(team IN ('art','fashion')),
 day TEXT,period TEXT CHECK(period IN ('before','after')),deadline INTEGER,ttl INTEGER,state TEXT,generation INTEGER DEFAULT 1,name TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS scans(id INTEGER PRIMARY KEY,ts INTEGER,session_id INTEGER,user_id INTEGER,device TEXT,ip TEXT,
 os TEXT,browser TEXT,latitude REAL,longitude REAL,result TEXT);
CREATE UNIQUE INDEX IF NOT EXISTS unique_scan ON scans(session_id,user_id) WHERE result='Present';
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,ts INTEGER,actor INTEGER,session_id INTEGER,student INTEGER,kind TEXT,detail TEXT,ip TEXT);
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,title TEXT,description TEXT,team TEXT CHECK(team IN ('art','fashion','all')),
 priority TEXT,start TEXT,deadline TEXT,assigned TEXT,status TEXT,reference INTEGER,deleted INTEGER DEFAULT 0,version INTEGER DEFAULT 1,fashion_team_id INTEGER);
CREATE TABLE IF NOT EXISTS work(id INTEGER PRIMARY KEY,task INTEGER REFERENCES tasks,student INTEGER REFERENCES users,
 actor INTEGER REFERENCES users,status TEXT,notes TEXT,attachment INTEGER,ts INTEGER,version INTEGER);
CREATE INDEX IF NOT EXISTS work_task ON work(task,version,student);
CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY,name TEXT,content BLOB);
CREATE INDEX IF NOT EXISTS network ON scans(session_id,ip);
CREATE INDEX IF NOT EXISTS days_student ON days(student,day);
CREATE TABLE IF NOT EXISTS id_login(student INTEGER PRIMARY KEY REFERENCES users);
CREATE TABLE IF NOT EXISTS roster_ids(
 student INTEGER PRIMARY KEY REFERENCES users,
 enrollment TEXT NOT NULL,
 primary_student INTEGER REFERENCES users
);
CREATE TABLE IF NOT EXISTS device_requests(student INTEGER PRIMARY KEY REFERENCES users,device TEXT,browser TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS updates(id INTEGER PRIMARY KEY,team TEXT CHECK(team IN ('art','fashion')),author INTEGER REFERENCES users,notes TEXT,ts INTEGER);
CREATE TABLE IF NOT EXISTS tickets(id TEXT PRIMARY KEY,session_id INTEGER REFERENCES sessions,device TEXT NOT NULL,deadline INTEGER NOT NULL,used INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS session_marks(session_id INTEGER REFERENCES sessions,student INTEGER REFERENCES users,present INTEGER NOT NULL,PRIMARY KEY(session_id,student));
CREATE TABLE IF NOT EXISTS fashion_teams(id INTEGER PRIMARY KEY,name TEXT NOT NULL,leader_id INTEGER REFERENCES users);
CREATE TABLE IF NOT EXISTS fashion_team_members(team_id INTEGER REFERENCES fashion_teams,student_id INTEGER REFERENCES users,PRIMARY KEY(team_id,student_id));
