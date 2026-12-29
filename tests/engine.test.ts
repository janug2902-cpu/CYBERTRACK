import test from "node:test";
import assert from "node:assert/strict";
import { seed } from "../lib/seed";
import {
  checkTree,
  tree,
  make,
  elapsed,
  review,
  streak,
  gap,
  goal,
  schema,
  shift,
  sum,
} from "../lib/model";
import { schedule } from "../lib/plan";
import { detect } from "../lib/files";
const { rows } = seed(),
  p = rows.find((x) => x.kind === "Profile")!,
  plan = rows.find((x) => x.kind === "Plan")!;
test("seed structure, schema and round trip", () => {
  const t = tree(rows);
  assert.equal(t.domains.length, 22);
  assert.equal(t.ordered.filter((x) => x.kind === "Topic").length, 92);
  assert.equal(t.all.length, 850);
  checkTree(rows);
  assert.equal(rows.filter((x) => x.kind === "Resource").length, 27);
  for (const x of JSON.parse(JSON.stringify(rows))) schema.parse(x);
});
test("nested aggregates, skipped items, weight and priority", () => {
  const d = make("Domain", "Domain"),
    a = make("Topic", "A", { parent: d.id }),
    b = make("Subtopic", "B", {
      parent: a.id,
      status: "Completed",
      weight: "3",
    }),
    c = make("Subtopic", "C", { parent: a.id, priority: "P2" }),
    skip = make("Topic", "Skip", { status: "Skipped" });
  const r = [a, b, c, d, skip],
    t = tree(r);
  assert.equal(t.progress(t.leaves.get(d.id)), 50);
  assert.equal(tree(r, { weighting: "Custom" }).progress(), 75);
  assert.equal(tree(r, { skipped: "Include" }).progress(), 33);
  assert.equal(t.progress(t.all.filter((x) => x.priority === "P1")), 100);
  assert.throws(() => checkTree([a, { ...d, parent: a.id }]));
  assert.throws(() =>
    checkTree([b, { ...c, parent: b.id }, { ...a, parent: c.id }]),
  );
});
test("no overbooking with rest and limited daily capacity", () => {
  const result = schedule({ ...plan, hours: "0.5", rest: "0,6" }, rows);
  assert.ok(result.unscheduled.length);
  for (let i = 0; i < 30; i++) {
    const date = shift(plan.start, i),
      a = result.tasks.filter((x) => x.due === date);
    assert.ok(sum(a) <= 30);
    if ([0, 6].includes(new Date(date).getUTCDay())) assert.equal(a.length, 0);
  }
});
test("spaced recall, study duration and streaks", () => {
  const x = make("Revision", "Review"),
    date = "2026-01-01";
  assert.equal(review(x, "Good", p, date).due, "2026-01-04");
  assert.equal(review(x, "Again", p, date).due, "2026-01-02");
  assert.equal(elapsed({ ...x, seconds: "42", running: "1000" }, 5000), 46);
  assert.equal(elapsed({ ...x, seconds: "42" }, 5000), 42);
  assert.deepEqual(
    streak([date, date, "2026-01-02", "2026-01-05"], "2026-01-06"),
    { current: 1, longest: 2 },
  );
});
test("skill gap and study goal", () => {
  assert.equal(gap(make("Skill", "Skill", { level: "1", target: "4" })), 3);
  assert.equal(
    goal(make("Goal", "Study", { metric: "Session" }), [
      make("Session", "Focus", { minutes: "90" }),
    ]),
    1.5,
  );
});
test("unsafe input rejected", () => {
  for (const url of [
    "javascript:alert(1)",
    "data:text/html,abc",
    "file:///etc/hosts",
  ])
    assert.equal(
      schema.safeParse(make("Resource", "Test", { url })).success,
      false,
    );
  assert.equal(
    detect(new TextEncoder().encode("<script>alert(1)</script>")),
    null,
  );
  assert.equal(detect(new Uint8Array(3200000)), null);
  assert.equal(schema.safeParse({ ...p, zone: "Not/AZone" }).success, false);
});
