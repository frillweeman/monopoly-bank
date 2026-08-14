// SQLite's datetime('now') returns UTC without a timezone suffix; append "Z"
// so the browser parses it as UTC instead of local time.
export function parseServerTime(sqliteDatetime) {
  return new Date(sqliteDatetime.replace(" ", "T") + "Z");
}

export function relativeTime(sqliteDatetime, now = Date.now()) {
  const then = parseServerTime(sqliteDatetime).getTime();
  const diffSec = Math.max(0, Math.round((now - then) / 1000));
  if (diffSec < 5) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}
