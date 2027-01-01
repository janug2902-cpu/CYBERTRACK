import { type Row, byDate, done, shift } from "./model";

export function reminders(rows: Row[], p: Row, day: string) {
  const muted = new Set(p.muted?.split(",").map((s) => s.trim()));
  const until = shift(day, 1);
  return rows
    .flatMap((r) => {
      if (done(r) || muted.has(r.kind)) return [];
      const due = [r.due, r.interview, r.followUp, r.expiry]
        .filter((d) => d && d <= until)
        .sort()[0];
      return due ? [{ ...r, due }] : [];
    })
    .sort(byDate);
}

export function quietAt(time: string, start?: string, end?: string) {
  return !!(
    start &&
    end &&
    (start < end ? time >= start && time < end : time >= start || time < end)
  );
}
export function localClock(zone: string | undefined, now = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: zone,
  }).format(now);
}

// Find the next wall-clock reminder, including days that change UTC offset.
export function nextReminder(zone: string, time: string, now = Date.now()) {
  const clock = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: zone,
  });
  const first = (Math.floor(now / 60000) + 1) * 60000;
  for (let at = first; at < first + 50 * 3600000; at += 60000)
    if (clock.format(at) === time) return at;
  throw Error("Invalid reminder time");
}
