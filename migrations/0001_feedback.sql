CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  created INTEGER NOT NULL DEFAULT (unixepoch()),
  series TEXT NOT NULL CHECK(series IN ('couples','us','adults','self-care')),
  source TEXT NOT NULL CHECK(source IN ('ninja','other')),
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  again TEXT CHECK(again IN ('yes','maybe','no')),
  recommend TEXT CHECK(recommend IN ('yes','maybe','no')),
  note TEXT NOT NULL CHECK(length(note) <= 500)
) STRICT;
CREATE INDEX IF NOT EXISTS feedback_created ON feedback(created);
