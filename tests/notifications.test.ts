import { test } from "node:test";
import assert from "node:assert/strict";
import { make } from "../lib/model";
import { quietAt, nextReminder, reminders } from "../lib/reminders";
import { validDestination, deviceKeys } from "../lib/daily";
import push from "web-push";

test("daily scheduling respects local dates, DST and quiet hours", () => {
  assert.equal(quietAt("01:30", "22:00", "07:00"), true);
  assert.equal(quietAt("07:00", "22:00", "07:00"), false);
  assert.equal(quietAt("12:30", "12:00", "13:00"), true);
  assert.equal(quietAt("12:30"), false);
  assert.equal(
    nextReminder("Asia/Kolkata", "09:00", Date.parse("2026-06-01T04:00Z")),
    Date.parse("2026-06-02T03:30Z"),
  );
  assert.equal(
    nextReminder("America/New_York", "09:00", Date.parse("2026-03-07T22:00Z")),
    Date.parse("2026-03-08T13:00Z"),
  );
});
test("reminders are sorted, hide muted and completed items and preserve source dates", () => {
  const p = make("Profile", "Learner", { muted: "Lab, Note" });
  const rows = [
    make("Task", "Tomorrow", { due: "2026-01-02" }),
    make("Task", "Follow up", { followUp: "2025-12-31", due: "2026-01-20" }),
    make("Task", "Done", { status: "Completed", due: "2025-10-01" }),
    make("Lab", "Muted", { due: "2025-11-01" }),
  ];
  const items = reminders(rows, p, "2026-01-01");
  assert.deepEqual(
    items.map((r) => r.title),
    ["Follow up", "Tomorrow"],
  );
  assert.equal(rows[1].due, "2026-01-20");
});
test("delivery accepts only known push provider endpoints and generated per-device keys", () => {
  for (const url of [
    "https://fcm.googleapis.com/fcm/send/test",
    "https://web.push.apple.com/Q/test",
    "https://updates.push.services.mozilla.com/wpush/v2/test",
  ])
    assert.equal(validDestination(url), true);
  for (const url of [
    "https://example.org/send",
    "http://web.push.apple.com/path",
    "https://web.push.apple.com.invalid/path",
    "https://web.push.apple.com:444/path",
  ])
    assert.equal(validDestination(url), false);
  assert.ok(deviceKeys.safeParse(push.generateVAPIDKeys()).success);
});
