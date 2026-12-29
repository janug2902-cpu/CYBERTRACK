import test from "node:test";
import assert from "node:assert/strict";
import { make } from "../lib/model";
import {
  recoveryGroups,
  removalChanges,
  removalFor,
  restoreChanges,
} from "../lib/trash";

test("restoration preserves independent deletions, archived children and linked notes", () => {
  const domain = make("Domain", "Domain");
  const topic = make("Topic", "Topic", { parent: domain.id });
  const child = make("Subtopic", "Child", { parent: topic.id });
  const prior = make("Subtopic", "Prior", {
    parent: topic.id,
    deleted: "2026-01-01",
  });
  const archived = make("Subtopic", "Archive", {
    parent: topic.id,
    archived: "2026-01-01",
  });
  const note = make("Note", "Keep", { link: child.id });
  const all = [domain, topic, child, prior, archived, note];
  const affected = removalFor(all, [domain, topic], "deleted");
  assert.deepEqual(affected.affected, [domain, topic, child]);
  const deleted = removalChanges(affected, "2026-01-02");
  const result = [...deleted, prior, archived, note];
  assert.equal(recoveryGroups(result).length, 3);
  assert.throws(() => restoreChanges(result, [prior]), /Restore/);
  assert.deepEqual(
    restoreChanges(result, deleted).map((r) => r.title),
    ["Domain", "Topic", "Child"],
  );
});

test("a plan includes only its own tasks and never removes the profile", () => {
  const p = make("Profile", "Name");
  const plan = make("Plan", "Plan");
  const task = make("Task", "Study", { plan: plan.id });
  const other = make("Task", "Independent");
  const changes = removalFor([p, plan, task, other], [p, plan], "archived");
  assert.deepEqual(changes.affected, [plan, task]);
});
