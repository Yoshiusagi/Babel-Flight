-- プロフィール: the exam target's name (e.g. "TOEIC 800点"), shown as 目標 when set. additive only.
ALTER TABLE bf_profile ADD COLUMN target TEXT NOT NULL DEFAULT '';
