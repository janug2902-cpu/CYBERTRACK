import { z } from "zod";
export const kinds = [
  "Profile",
  "Category",
  "Domain",
  "Topic",
  "Subtopic",
  "Resource",
  "Lab",
  "Note",
  "Version",
  "Revision",
  "Flashcard",
  "Question",
  "Attempt",
  "Interview",
  "Project",
  "Certification",
  "Job",
  "Skill",
  "Goal",
  "Plan",
  "Task",
  "Session",
  "Event",
  "Review",
  "File",
] as const;
export type Kind = (typeof kinds)[number];
export type Row = {
  id: string;
  kind: Kind;
  title: string;
  parent: string;
  link: string;
  status: string;
  created: string;
  updated: string;
  order: string;
} & Record<string, string>;
export type Snapshot = {
  revision: number;
  rows: Row[];
  local?: boolean;
  browser?: boolean;
};
export const levels = ["Category", "Domain", "Topic", "Subtopic"];
export const isNode = (r: Row) => levels.includes(r.kind);
export const active = (r: Row) => !r.deleted && !r.archived;
export const done = (r: Row) =>
  [
    "Completed",
    "Mastered",
    "Completed with guidance",
    "Completed independently",
    "Passed",
    "Earned",
    "Ready",
  ].includes(r.status);
export const checks = [
  "Theory understood",
  "Notes created",
  "Video or reading completed",
  "Guided practical completed",
  "Independent practical completed",
  "Prevention or mitigation understood",
  "Assessment passed",
  "Revision completed",
  "Can explain during an interview",
];
export const statuses = [
  "Not started",
  "Planned",
  "In progress",
  "Theory completed",
  "Practical pending",
  "Revision required",
  "Completed",
  "Mastered",
  "On hold",
  "Skipped",
];
export const priorities = ["P1", "P2", "P3"],
  difficulties = ["Beginner", "Intermediate", "Advanced", "Expert"];
export function make(
  kind: Kind,
  title: string,
  props: Record<string, string> = {},
): Row {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    kind,
    title,
    parent: "",
    link: "",
    status: "Not started",
    created: now,
    updated: now,
    order: String(Date.now()),
    ...(isNodeKind(kind)
      ? {
          priority: "P1",
          difficulty: "Beginner",
          minutes: "30",
          level: "0",
          weight: "1",
        }
      : {}),
    ...props,
  };
}
function isNodeKind(k: Kind) {
  return levels.includes(k);
}
export const url = z
  .string()
  .url()
  .refine((x) => /^https?:\/\//i.test(x), "Use an HTTP or HTTPS URL");
export const dates = [
  "date",
  "start",
  "end",
  "due",
  "last",
  "exam",
  "followUp",
  "interview",
  "expiry",
  "completed",
  "applied",
  "deadline",
];
export const numeric = [
  "minutes",
  "weight",
  "hours",
  "weekly",
  "level",
  "target",
  "rating",
  "score",
  "pass",
  "focus",
  "shortBreak",
  "longBreak",
  "minimum",
  "confidence",
  "order",
  "price",
  "attempts",
  "hints",
  "step",
  "actual",
  "limit",
  "cost",
  "seconds",
  "running",
];
export const schema = z
  .record(
    z
      .string()
      .regex(/^[a-zA-Z][a-zA-Z0-9_]{0,49}$/)
      .refine((k) => !["constructor", "prototype", "toString"].includes(k)),
    z.string().max(200000),
  )
  .superRefine((r, c) => {
    const issue = (message: string) => c.addIssue({ code: "custom", message });
    if (
      !z.uuid().safeParse(r.id).success ||
      !kinds.includes(r.kind as Kind) ||
      !r.title?.trim() ||
      r.title.length > 300 ||
      ["parent", "link", "status", "created", "updated", "order"].some(
        (k) => typeof r[k] !== "string",
      )
    )
      issue("Check the record type, ID and title");
    for (const k of ["url", "repo", "website"])
      if (r[k] && !url.safeParse(r[k]).success)
        issue("Only HTTP and HTTPS links are supported");
    for (const k of dates)
      if (r[k] && !z.iso.date().safeParse(r[k]).success)
        issue("Invalid date for " + k);
    for (const k of numeric)
      if (r[k] && (!Number.isFinite(+r[k]) || +r[k] < 0))
        issue("Invalid number for " + k);
    if (
      +r.level > 5 ||
      +r.rating > 5 ||
      +r.pass > 100 ||
      +r.score > 100 ||
      +r.hours > 24 ||
      (+r.target > 5 && r.kind === "Skill")
    )
      issue("Value outside allowed range");
    if (r.start && r.end && r.start > r.end)
      issue("End date must follow start date");
    if (r.kind === "Profile") {
      if (
        !r.start ||
        !r.end ||
        !r.zone ||
        r.archived ||
        r.deleted ||
        !["Dark", "Light", "System"].includes(r.theme)
      )
        issue("An active profile requires dates, theme and time zone");
      try {
        new Intl.DateTimeFormat("en", { timeZone: r.zone });
      } catch {
        issue("Invalid timezone");
      }
      if (
        !r.intervals?.match(/^[1-9]\d{0,2}(,[1-9]\d{0,2})*$/) ||
        !(+r.hours > 0)
      )
        issue("Check study hours and intervals, e.g. 1,3,7,14,30");
    }
    if (r.kind === "Plan") {
      if (
        !r.start ||
        !r.end ||
        !r.hours ||
        +r.hours <= 0 ||
        r.availability
          ?.split(",")
          .some((s) => s && (!Number.isFinite(+s) || +s < 0 || +s > 24))
      )
        issue("Enter plan dates and valid hours");
    }
    if (
      r.kind === "Session" &&
      (!r.date || (r.status !== "Active" && r.minutes === undefined))
    )
      issue("Enter a date and duration");
    if (r.kind === "Resource" && !r.url) issue("A resource needs a URL");
    if (r.kind === "Question" && !r.answer?.trim())
      issue("Enter the correct answer");
    if (r.kind === "Goal" && !(+r.target > 0)) issue("Enter a positive goal");
    if (r.kind === "File" && !/^[a-f0-9-]{36}\.(pdf|png|jpg|txt)$/.test(r.path))
      issue("Invalid file");
  })
  .transform((x) => x as Row);
export function checkTree(rows: Row[]) {
  const index = new Map(rows.map((r) => [r.id, r]));
  if (index.size !== rows.length) throw Error("Duplicate record");
  for (const r of rows) {
    let p = r;
    const seen = new Set([p.id]);
    while (p.parent) {
      const a = index.get(p.parent);
      if (
        !a ||
        !isNode(a) ||
        !isNode(p) ||
        seen.has(a.id) ||
        seen.size > 100 ||
        levels.indexOf(a.kind) > levels.indexOf(p.kind)
      )
        throw Error("Invalid or circular parent");
      seen.add(a.id);
      p = a;
    }
    if (r.link && (!index.has(r.link) || r.link === r.id))
      throw Error("Missing or invalid link");
  }
}
export function today(zone?: string, d = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(d);
}
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
export function days(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
export function fmt(day: string, style = "short") {
  return new Date(day + "T12:00:00").toLocaleDateString(
    "en-US",
    style === "long"
      ? { weekday: "long", month: "long", day: "numeric", year: "numeric" }
      : { month: "short", day: "numeric" },
  );
}
export const duration = (n: number) =>
  n >= 60
    ? Math.floor(n / 60) +
      "h " +
      (Math.floor(n % 60) ? Math.floor(n % 60) + "m" : "")
    : Math.round(n) + "m";
export const pct = (a: number, b: number) =>
  b ? Math.round((100 * a) / b) : 0;
export const sum = (rs: Row[], k = "minutes") =>
  rs.reduce((s, r) => s + (+r[k] || 0), 0);
export function group(rs: Row[], key: string) {
  const m = new Map<string, Row[]>();
  for (const r of rs) {
    if (!m.has(r[key])) m.set(r[key], []);
    m.get(r[key])!.push(r);
  }
  return m;
}
export function tree(rows: Row[], p: Partial<Row> = {}) {
  const nodes = rows
    .filter(
      (r) =>
        isNode(r) && !r.deleted && (p.archives === "Include" || !r.archived),
    )
    .sort((a, b) => +a.order - +b.order);
  const index = new Map(nodes.map((r) => [r.id, r]));
  const children = group(nodes, "parent"),
    leaves = new Map<string, Row[]>(),
    path = new Map<string, Row[]>(),
    ordered: Row[] = [];
  function visit(r: Row, anc: Row[]): Row[] {
    ordered.push(r);
    path.set(r.id, anc);
    const kids = children.get(r.id) || [];
    const all = kids.length
      ? kids.flatMap((k) => visit(k, [...anc, r]))
      : ["Topic", "Subtopic"].includes(r.kind) &&
          (r.status !== "Skipped" || p.skipped === "Include")
        ? [r]
        : [];
    leaves.set(r.id, all);
    return all;
  }
  const all = (children.get("") || []).flatMap((r) => visit(r, []));
  function progress(rs = all, test = done) {
    const w = (r: Row) =>
      p.weighting === "Minutes"
        ? +r.minutes || 1
        : p.weighting === "Custom"
          ? +r.weight || 1
          : 1;
    return pct(
      rs.reduce((s, r) => s + (test(r) ? w(r) : 0), 0),
      rs.reduce((s, r) => s + w(r), 0),
    );
  }
  return {
    index,
    children,
    leaves,
    path,
    ordered,
    all,
    progress,
    domains: ordered.filter((r) => r.kind === "Domain"),
  };
}
export function elapsed(r: Row, now = Date.now()) {
  const secs = +r.seconds || 0;
  return (
    secs + (r.running ? Math.max(0, Math.floor((now - +r.running) / 1000)) : 0)
  );
}
export function review(r: Row, rating: string, p: Row, day: string) {
  const list = p.intervals.split(",").map(Number),
    i = +r.step || 0;
  const step =
    rating === "Again"
      ? 0
      : rating === "Hard"
        ? Math.max(0, i - 1)
        : i + (rating === "Easy" ? 2 : 1);
  const interval =
    list[step] ||
    Math.min(365, list[list.length - 1] * 2 ** (step - list.length + 1));
  return {
    ...r,
    last: day,
    due: shift(
      day,
      rating === "Again"
        ? 1
        : rating === "Hard"
          ? Math.ceil(interval / 2)
          : interval,
    ),
    step: String(step),
    recall: rating,
    status: "Scheduled",
  };
}
export function streak(dates: string[], day: string) {
  const ds = [...new Set(dates)].filter((d) => d <= day).sort();
  let current = 0,
    longest = 0,
    prev = "";
  for (const d of ds) {
    current = prev && days(prev, d) === 1 ? current + 1 : 1;
    prev = d;
    longest = Math.max(current, longest);
  }
  return { current: prev >= shift(day, -1) ? current : 0, longest };
}
export const gap = (r: Row) => Math.max(0, +r.target - (+r.level || 0));
export function goal(g: Row, rs: Row[]) {
  const list = rs.filter(
    (x) =>
      x.kind === g.metric &&
      (!g.start || (x.completed || x.date || x.applied || "") >= g.start) &&
      (!g.due || (x.completed || x.date || x.applied || "") <= g.due),
  );
  return g.metric === "Session"
    ? sum(
        list.filter((x) => x.status !== "Active" && !x.type?.includes("break")),
      ) / 60
    : g.metric === "Attempt"
      ? Math.max(0, ...list.map((x) => +x.score || 0))
      : list.filter(
          (x) =>
            done(x) || x.kind === "Review" || (x.kind === "Job" && x.applied),
        ).length;
}
export const byDate = (a: Row, b: Row) =>
  (a.due || "9999").localeCompare(b.due || "9999") || +a.order - +b.order;
export const matches = (r: Row, q: string) =>
  q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((s) =>
      [
        r.title,
        r.tags,
        r.description,
        r.body,
        r.platform,
        r.company,
        r.deck,
        r.role,
        r.folder,
      ]
        .join(" ")
        .toLowerCase()
        .includes(s),
    );
