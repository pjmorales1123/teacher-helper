// Grammar Foundations tables. Idempotent; appended to the main schema.
export const FOUNDATIONS_SQL = `
CREATE TABLE IF NOT EXISTS lf_state (
  student_id TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
  placed     INTEGER NOT NULL DEFAULT 0,
  stage      INTEGER NOT NULL DEFAULT 0,
  placement  TEXT NOT NULL DEFAULT '{}',
  checkpoint INTEGER,
  xp_day     TEXT,
  xp_today   INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS lf_topics (
  student_id    TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  topic         TEXT NOT NULL,
  state         TEXT NOT NULL DEFAULT 'new',
  gate_level    INTEGER NOT NULL DEFAULT 1,
  gate_misses   INTEGER NOT NULL DEFAULT 0,
  passes        INTEGER NOT NULL DEFAULT 0,
  nohint        INTEGER NOT NULL DEFAULT 0,
  box           INTEGER NOT NULL DEFAULT 0,
  due           TEXT,
  review_misses INTEGER NOT NULL DEFAULT 0,
  last_miss     TEXT,
  mission       INTEGER NOT NULL DEFAULT 0,
  assigned      INTEGER NOT NULL DEFAULT 0,
  started       TEXT,
  updated       TEXT,
  PRIMARY KEY (student_id, topic)
);
CREATE TABLE IF NOT EXISTS lf_answers (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  item_key   TEXT NOT NULL,
  topic      TEXT NOT NULL,
  stage      INTEGER NOT NULL,
  context    TEXT NOT NULL,
  correct    INTEGER NOT NULL,
  code       TEXT,
  response   TEXT,
  ms         INTEGER,
  day        TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lf_answers_student ON lf_answers(student_id, day);
CREATE INDEX IF NOT EXISTS idx_lf_answers_day ON lf_answers(day, item_key);
CREATE TABLE IF NOT EXISTS lf_events (
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  eid        TEXT NOT NULL,
  result     TEXT NOT NULL,
  PRIMARY KEY (student_id, eid)
);
CREATE TABLE IF NOT EXISTS lf_flags (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL,
  stage      INTEGER,
  topic      TEXT,
  detail     TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS lf_rank_parts (
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  rank       INTEGER NOT NULL,
  part       TEXT NOT NULL,
  how        TEXT NOT NULL DEFAULT 'test',
  day        TEXT NOT NULL,
  PRIMARY KEY (student_id, rank, part)
);
CREATE TABLE IF NOT EXISTS lf_tests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id  TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL,
  stage       INTEGER NOT NULL,
  keys        TEXT NOT NULL,
  score       INTEGER,
  total       INTEGER NOT NULL,
  passed      INTEGER,
  started_at  TEXT NOT NULL DEFAULT (datetime('now')),
  finished_at TEXT
);
CREATE TABLE IF NOT EXISTS lf_topic_review (
  topic       TEXT PRIMARY KEY,
  status      TEXT NOT NULL,
  reviewed_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;
