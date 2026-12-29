import { Row, tree, sum, done, shift, pct, days, group } from "./model";
export function studyEvidence(
  rows: Row[],
  t: ReturnType<typeof tree>,
  sessions: Row[],
  attempts: Row[],
) {
  const index = new Map(rows.map((r) => [r.id, r]));
  const map = new Map<
    string,
    { minutes: number; attempts: Row[]; latest: string }
  >();
  for (const r of [...sessions, ...attempts]) {
    let cursor = index.get(r.link);
    const visited = new Set<string>();
    while (cursor && !t.index.has(cursor.id) && !visited.has(cursor.id)) {
      visited.add(cursor.id);
      cursor = index.get(cursor.link);
    }
    if (!cursor || !t.index.has(cursor.id)) continue;
    for (const node of [...(t.path.get(cursor.id) || []), cursor]) {
      const item = map.get(node.id) || { minutes: 0, attempts: [], latest: "" };
      if (r.kind === "Session") {
        item.minutes += +r.minutes || 0;
        if (r.date > item.latest) item.latest = r.date;
      } else item.attempts.push(r);
      map.set(node.id, item);
    }
  }
  return map;
}
export function estimate(day: string, completed: Row[], remaining: number) {
  const times = completed.filter(
    (r) => done(r) && r.completed <= day && r.completed >= shift(day, -29),
  );
  const dates = Array.from(group(times, "completed").keys()).sort();
  if (!remaining || dates.length < 7 || times.length < 10) return "";
  const length = days(dates[0], day) + 1;
  return shift(day, Math.ceil((remaining * length) / times.length));
}
export function overviewStats(rows: Row[], day: string, profile: Row) {
  const sessions = rows.filter(
    (x) =>
      x.kind === "Session" &&
      x.status !== "Active" &&
      !x.type?.includes("break"),
  );
  const weekStart = shift(
    day,
    -(
      (new Date(day).getUTCDay() + (profile.weekStart === "Sunday" ? 0 : 6)) %
      7
    ),
  );
  const week = sessions.filter((x) => x.date >= weekStart && x.date <= day);
  const reviews = rows.filter((x) => x.kind === "Revision"),
    scores = rows.filter((x) => x.kind === "Attempt" && x.type === "Question");
  return {
    weekly: sum(week),
    weekStart,
    revisions: pct(
      reviews.filter((x) => x.last || done(x)).length,
      reviews.length,
    ),
    score: scores.length
      ? Math.round(sum(scores, "score") / scores.length) + "%"
      : "—",
  };
}
