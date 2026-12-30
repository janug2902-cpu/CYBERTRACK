import { test } from "node:test";
import assert from "node:assert/strict";
import { seed } from "../lib/seed";
import { schema, tree, make, checkTree } from "../lib/model";
import {
  buildModel,
  canonical,
  defaults,
  additions,
  specs,
} from "../app/roadmap/model";
import catalogue from "../app/roadmap/catalogue.json";
import tools from "../app/roadmap/tools.json";
import { roleDescriptions } from "../app/roadmap/roles";

test("roadmap preserves the original tree, shares IDs and adds missing records once", () => {
  const { rows } = seed(),
    before = JSON.stringify(rows),
    t = tree(rows);
  const m = buildModel(t, rows, defaults);
  assert.equal(m.categories.length, 9);
  assert.equal(specs.length, 66);
  assert.equal(catalogue.days.length, 30);
  assert.equal(catalogue.careers.flatMap((x) => x.items).length, 52);
  assert.ok(
    catalogue.careers
      .flatMap((x) => x.items)
      .every((role) => roleDescriptions[role]),
  );
  assert.deepEqual(
    catalogue.tools.flatMap((x) => x.items).sort(),
    Object.keys(tools).sort(),
  );
  assert.equal(m.lookup.get("1.1-0")?.items.length, 7);
  assert.equal(m.lookup.get("1.1")?.items.length, 50);
  assert.equal(m.by(m.categories.map((c) => c.id)).length, t.all.length);
  for (const b of m.categories)
    assert.equal(b.items.length, new Set(b.items.map((x) => x.id)).size);
  const ref = m.linked.get(canonical("Zero Trust"))!;
  assert.ok(m.lookup.get("5.4")!.items.includes(ref));
  assert.ok(m.lookup.get("1.1")!.items.includes(ref));
  assert.equal(JSON.stringify(rows), before);
  const missing = [...m.missing.values()];
  assert.ok(missing.length > 0);
  const added = additions(m, t, [...missing, ...missing]);
  added.forEach((x) => schema.parse(x));
  assert.equal(
    added.filter((x) => x.kind === "Subtopic").length,
    missing.length,
  );
  const next = [...rows, ...added];
  checkTree(next);
  const model = buildModel(tree(next), next, defaults);
  assert.equal(model.missing.size, 0);
  assert.equal(additions(model, tree(next), missing).length, 0);
  for (const d of model.domains) assert.ok(d.items.length > 0, d.title);
  assert.equal(
    model.by(model.categories.map((x) => x.id)).length,
    tree(next).all.length,
  );
});
test("weights, archived and skipped records and nested curriculum additions use store rules", () => {
  const { rows } = seed();
  const a = rows.find((x) => x.title === "CIA triad" && x.kind === "Subtopic")!,
    b = rows.find(
      (x) => x.title === "Confidentiality" && x.kind === "Subtopic",
    )!;
  a.archived = "2026-01-01";
  b.status = "Skipped";
  const nested = make("Subtopic", "Custom checkpoint", {
    parent: rows.find((x) => x.title === "Availability")!.id,
  });
  rows.push(nested);
  for (const flag of ["Include", "Exclude"]) {
    const t = tree(rows, {
        skipped: flag,
        archives: flag,
        weighting: "Minutes",
      }),
      m = buildModel(t, rows, defaults);
    for (const r of [a, b]) {
      assert.equal(m.by(["1"]).includes(r), flag === "Include");
      assert.equal(m.missing.has(canonical(r.title)), false);
    }
    assert.ok(m.by(["1"]).includes(nested));
    assert.equal(m.by(m.categories.map((x) => x.id)).length, t.all.length);
  }
});
