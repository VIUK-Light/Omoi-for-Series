CREATE TABLE IF NOT EXISTS ad_referrers (
  day TEXT NOT NULL,
  landing TEXT NOT NULL CHECK(landing IN ('series','couples')),
  domain TEXT NOT NULL CHECK(length(domain) BETWEEN 1 AND 100),
  visits INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(day,landing,domain)
) STRICT, WITHOUT ROWID;
