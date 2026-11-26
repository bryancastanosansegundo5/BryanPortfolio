CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL, -- milisegundos UTC
  site TEXT NOT NULL,
  path TEXT NOT NULL,
  referrer TEXT,
  country TEXT,
  device TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS visits_created_at ON visits (created_at);

-- Solo intentos de acceso fallidos; los antiguos se borran al registrar otro.
CREATE TABLE IF NOT EXISTS login_failures (
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_failures_ip ON login_failures (ip_hash, created_at);
