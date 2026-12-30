SELECT CASE domain WHEN 'unknown' THEN '不明' WHEN 'relay' THEN '忍者広告関連'
  WHEN 'internal' THEN '自サイト' ELSE domain END AS 参照元,
  sum(visits) AS 合計,
  sum(CASE WHEN landing='series' THEN visits ELSE 0 END) AS シリーズ一覧,
  sum(CASE WHEN landing='couples' THEN visits ELSE 0 END) AS Couples
FROM ad_referrers WHERE day >= date('now','+9 hours','-29 days')
GROUP BY domain ORDER BY 合計 DESC, domain;
