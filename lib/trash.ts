import { active, elapsed, group, type Row } from "./model";

export type Removal = {
  roots: Row[];
  affected: Row[];
  key: "deleted" | "archived";
};

// Follow containment only. A reference from a note, project or resource
// doesn't make it a child of the record being removed.
export function removalFor(
  all: Row[],
  selected: Row[],
  key: Removal["key"],
): Removal {
  const live = all.filter(active);
  const index = new Map(live.map((r) => [r.id, r]));
  const children = group(live, "parent");
  const tasks = group(
    live.filter((r) => r.kind === "Task"),
    "plan",
  );
  const roots = [...new Set(selected.map((r) => r.id))]
    .map((id) => index.get(id))
    .filter((r): r is Row => !!r && r.kind !== "Profile");
  const seen = new Map<string, Row>();
  function visit(r: Row) {
    if (seen.has(r.id)) return;
    seen.set(r.id, r);
    children.get(r.id)?.forEach(visit);
    if (r.kind === "Plan") tasks.get(r.id)?.forEach(visit);
  }
  roots.forEach(visit);
  return { roots, affected: [...seen.values()], key };
}

export function removalChanges(removal: Removal, day: string) {
  const batch = crypto.randomUUID();
  return removal.affected.map((r) => {
    const change: Row = { ...r, [removal.key]: day, removalBatch: batch };
    if (r.kind === "Session" && r.status === "Active") {
      const seconds = Math.min(elapsed(r), +r.limit || Infinity);
      Object.assign(change, {
        status: "Completed",
        running: "",
        seconds: String(seconds),
        minutes: String(Math.round(seconds / 0.6) / 100),
        ended: new Date().toISOString(),
      });
    }
    return change;
  });
}

export function recoveryGroups(all: Row[]) {
  const groups = new Map<string, Row[]>();
  for (const r of all) {
    if (active(r)) continue;
    const id = r.removalBatch || r.id;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(r);
  }
  return [...groups.values()].sort((a, b) =>
    b[0].updated.localeCompare(a[0].updated),
  );
}

export function restoreChanges(all: Row[], items: Row[]) {
  const ids = new Set(items.map((r) => r.id));
  const hiddenParent = all.find(
    (r) =>
      !active(r) &&
      !ids.has(r.id) &&
      items.some((x) => x.parent === r.id || x.plan === r.id),
  );
  if (hiddenParent) throw Error("Restore “" + hiddenParent.title + "” first.");
  return items.map((r) => ({
    ...r,
    archived: "",
    deleted: "",
    removalBatch: "",
  }));
}
