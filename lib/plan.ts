import { Row, make, shift, days, done, tree, sum } from "./model";
export const month = [
  [1],
  [1],
  [2],
  [2],
  [3],
  [3],
  [4, 5],
  [6],
  [6],
  [6],
  [7],
  [7],
  [7],
  [8],
  [9],
  [10],
  [10],
  [10],
  [11],
  [12],
  [13],
  [14],
  [15],
  [15],
  [16],
  [17],
  [18],
  [19, 20, 21],
  [22],
  [22],
];
export function schedule(plan: Row, records: Row[]) {
  const t = tree(records),
    tasks: Row[] = [],
    unscheduled: Row[] = [];
  const n = days(plan.start, plan.end) + 1;
  if (!(n > 0 && n <= 1096 && +plan.hours > 0 && +plan.hours <= 24))
    throw Error("Choose 1–1096 days and up to 24 hours per day");
  const weekly = +plan.weekly * 60 || Infinity,
    used = new Map<number, number>();
  const slots = Array.from({ length: n }, (_, i) => {
    const due = shift(plan.start, i),
      dow = new Date(due).getUTCDay(),
      week = Math.floor(i / 7);
    const available = plan.rest?.split(",").includes(String(dow))
      ? 0
      : Math.min(
          weekly - (used.get(week) || 0),
          Math.round(60 * +(plan.availability?.split(",")[dow] || plan.hours)),
        );
    used.set(week, (used.get(week) || 0) + available);
    const reserved = sum(
      records.filter(
        (r) =>
          ["Task", "Lab", "Revision"].includes(r.kind) &&
          !done(r) &&
          r.due === due &&
          r.plan !== plan.id,
      ),
    );
    return { due, left: Math.max(0, available - reserved) };
  });
  const capacity = slots.reduce((s, x) => s + x.left, 0);
  const eligible = t.all.filter(
    (r) =>
      !done(r) &&
      +r.level < 5 &&
      (!plan.scope ||
        plan.scope === "All" ||
        plan.scope === "Foundation" ||
        r.priority === plan.scope),
  );
  const domain = (r: Row) => t.path.get(r.id)?.find((a) => a.kind === "Domain");
  let estimate = 0,
    earliest = 0;
  const placed = new Set<string>();
  function add(r: Row, start: number, stop: number) {
    if (placed.has(r.id)) return;
    placed.add(r.id);
    const cost = Math.ceil((+r.minutes || 30) * (+r.level >= 3 ? 0.5 : 1));
    estimate += cost;
    const pre = t.index.get(r.prerequisite);
    if (pre && !done(pre) && !tasks.some((x) => x.link === pre.id)) {
      unscheduled.push(r);
      return;
    }
    let remaining = cost;
    for (let i = Math.max(start, earliest); i < stop && remaining > 0; i++) {
      const slot = slots[i],
        minutes = Math.min(slot.left, remaining);
      if (minutes <= 0) continue;
      earliest = i;
      slot.left -= minutes;
      remaining -= minutes;
      tasks.push(
        make(
          "Task",
          r.title +
            (cost === minutes
              ? ""
              : " · " + (cost - remaining + minutes) + "/" + cost + " min"),
          {
            link: r.id,
            plan: plan.id,
            due: slot.due,
            priority: r.priority || "P1",
            minutes: String(minutes),
            order: String(tasks.length),
            status: "Planned",
          },
        ),
      );
    }
    if (remaining) unscheduled.push({ ...r, minutes: String(remaining) });
  }
  if (plan.scope === "Foundation") {
    const queues = Array.from({ length: 22 }, (_, i) =>
      eligible.filter(
        (x) => domain(x)?.number === String(i + 1) && x.priority === "P1",
      ),
    );
    month.forEach((ids, i) => {
      const a = Math.floor((i * n) / 30),
        b = Math.max(a + 1, Math.floor(((i + 1) * n) / 30));
      for (const id of ids) {
        const q = queues[id - 1] || [];
        if (i === 29)
          q.sort(
            (x, y) =>
              Number(!/interview|application/i.test(x.title)) -
              Number(!/interview|application/i.test(y.title)),
          );
        const count = ids.length > 1 ? 1 : 3;
        for (const item of q.splice(0, count)) add(item, a, b);
      }
      const d = t.domains.find((x) => x.number === String(ids[0]));
      if (d && ids.length === 1)
        add(
          make(
            "Lab",
            i === 29
              ? "Review notes and rehearse interview answers"
              : "Practice · " + d.title,
            { minutes: "30", link: d.id },
          ),
          a,
          b,
        );
    });
  } else {
    const score = (x: Row) =>
      Number(x.priority?.slice(1) || 2) * 10 -
      (plan.specialty && domain(x)?.title === plan.specialty ? 5 : 0);
    const queue = eligible.sort((x, y) => score(x) - score(y));
    for (const r of queue) {
      const pre = queue.find((x) => x.id === r.prerequisite);
      if (pre) add(pre, 0, n);
      add(r, 0, n);
    }
  }
  for (const task of tasks)
    if (!t.index.has(task.link)) {
      task.link = t.domains.find((d) => task.title.endsWith(d.title))?.id || "";
      task.type = "Practice";
    }
  return { tasks, estimate, capacity, unscheduled };
}
