const allowed = new Set(['id','series','source','rating','again','recommend','note','turnstileToken']);
const choice = value => [null, 'yes', 'maybe', 'no'].includes(value);

export function feedbackValues(body) {
  if (!body || typeof body !== 'object' || Object.keys(body).some(k => !allowed.has(k))) return null;
  const { id, series, source, rating, again = null, recommend = null, note = '' } = body;
  if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
    || !['couples','us','adults','self-care'].includes(series)
    || !['ninja','other'].includes(source)
    || !Number.isInteger(rating) || rating < 1 || rating > 5
    || !choice(again) || !choice(recommend)
    || typeof note !== 'string' || note.length > 500 || note.includes('\0')) return null;
  return [id, series, source, rating, again, recommend, note.trim()];
}

export const insertFeedback = 'INSERT INTO feedback(id,series,source,rating,again,recommend,note) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING';
export const expireFeedback = "DELETE FROM feedback WHERE created < unixepoch('now','-30 days')";
