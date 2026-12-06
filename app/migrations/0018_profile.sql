-- プロフィール (additive only). See src/lib/social.server.ts.
-- 公開 (vis = 1): anyone who opens this profile by friend code sees it. 非公開 (vis = 0): only friends do.
CREATE TABLE IF NOT EXISTS bf_profile (
  uid TEXT PRIMARY KEY,
  prof TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT '',
  goal INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  rk INTEGER NOT NULL DEFAULT 0,
  vis INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);
