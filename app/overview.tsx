"use client";
import { overviewStats } from "@/lib/study";
import { memo, useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  CalendarDays,
  Clock3,
  Flame,
  FlaskConical,
  Play,
  Timer,
  Check,
  CircleDashed,
  BookOpen,
  SlidersHorizontal,
  Plus,
  GripVertical,
} from "lucide-react";
import { motion } from "motion/react";
import {
  DndContext,
  useDraggable,
  useDroppable,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  Row,
  byDate,
  done,
  fmt,
  days,
  sum,
  duration,
  streak,
  shift,
} from "@/lib/model";
import {
  useStore,
  DomainIcon,
  Bar,
  Empty,
  Dialog,
  RecordActions,
} from "./store";
const Mountain = memo(function Mountain() {
  function h(x: number, z: number) {
    const hill = (a: number, b: number, w: number, d: number) =>
      Math.exp(-(((x - a) / w) ** 2 + ((z - b) / d) ** 2));
    return (
      199 +
      z * 1.5 -
      133 * hill(415, 19, 84, 22) -
      65 * hill(307, 36, 105, 15) -
      83 * hill(554, 47, 115, 20) -
      44 * hill(160, 55, 100, 14) -
      36 * hill(435, 64, 100, 13) -
      30 * hill(240, 15, 85, 11) +
      Math.sin(x * 0.043 + z * 0.16) * 6 +
      Math.cos(x * 0.083 - z * 0.24) * 2 +
      Math.sin(x * 0.017 - z * 0.21) * 6
    );
  }
  const line = (z: number) =>
    Array.from({ length: 170 }, (_, i) => {
      const x = i * 4;
      return (i ? "L" : "M") + x + " " + h(x, z).toFixed(1);
    }).join(" ");
  const top = h(415, 19);
  return (
    <svg
      className="mountain"
      viewBox="0 0 640 280"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ridge">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset=".36" stopColor="currentColor" stopOpacity=".38" />
          <stop offset=".65" stopColor="currentColor" stopOpacity=".9" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".32" />
        </linearGradient>
        <pattern id="dots" width="19" height="19" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".8" fill="currentColor" opacity=".22" />
        </pattern>
      </defs>
      <path fill="url(#dots)" d="M0 0H640V280H0Z" />
      {[
        [122, 130],
        [217, 56],
        [320, 98],
        [553, 70],
        [603, 116],
        [500, 28],
      ].map(([x, y]) => (
        <path
          key={x}
          d={"M" + x + " " + y + "h8m-4 -4v8"}
          stroke="currentColor"
          opacity=".42"
        />
      ))}
      {Array.from({ length: 85 }, (_, z) => (
        <path
          key={z}
          d={line(z) + " L680 360H0Z"}
          stroke="url(#ridge)"
          strokeWidth={z % 5 === 0 ? 1.12 : 0.68}
          fill="var(--card)"
        />
      ))}
      <g transform={"translate(415 " + (top - 4) + ")"}>
        <circle r="11" fill="#22c55e" opacity=".12" />
        <circle fill="#22c55e" r="4" />
        <path d="M0 -5V-47" stroke="currentColor" strokeWidth="1.7" />
        <path
          d="M1 -47q7 -4 14 0t13 0v15q-6 4-13 0t-14 0Z"
          fill="currentColor"
        />
      </g>
    </svg>
  );
});
export function TaskLine({ r }: { r: Row }) {
  const { complete, open, start, day } = useStore();
  return (
    <div className="task line">
      <button
        className={"box " + (done(r) ? "checked" : "")}
        onClick={() => complete(r)}
        aria-label={"Complete " + r.title}
      >
        {done(r) && <Check />}
      </button>
      <button
        className={"plain grow " + (done(r) ? "strike" : "")}
        onClick={() => open(r)}
      >
        {r.title}
      </button>
      <span className="badge">
        {r.type === "Practice" ? <FlaskConical /> : <BookOpen />}
        {r.type || "Theory"}
      </span>
      <small className={r.due < day && !done(r) ? "danger" : ""}>
        <Clock3 size={13} />
        {duration(+r.minutes || 0)}
      </small>
      <button
        className="plain"
        aria-label={"Start " + r.title}
        onClick={() => start(r)}
      >
        <Play size={15} />
      </button>
      <RecordActions row={r} compact />
    </div>
  );
}
const widgets = [
  "Today’s tasks",
  "Domain progress",
  "Learning activity",
  "Continue learning",
  "Upcoming revisions",
  "Pending labs",
  "Recent notes",
  "Bookmarked resources",
  "Overdue tasks",
  "Upcoming milestones",
  "Recommended focus",
  "Recent activity",
];
function Widget({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  const { setNodeRef } = useDroppable({ id: name }),
    { setNodeRef: handle, attributes, listeners } = useDraggable({ id: name });
  return (
    <section
      ref={setNodeRef}
      className={"panel widget " + (name === widgets[2] ? "full" : "")}
    >
      <button
        title="Drag to reorder"
        className="grip plain"
        ref={handle}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={14} />
      </button>
      {children}
    </section>
  );
}
export function Heatmap() {
  const { rows, day } = useStore();
  const values = Array.from({ length: 364 }, (_, i) => {
    const date = shift(day, i - 363);
    return {
      date,
      n: rows.filter(
        (r) =>
          (r.date === date &&
            ["Session", "Review", "Attempt"].includes(r.kind) &&
            r.status !== "Active") ||
          (r.completed === date && r.kind === "Subtopic"),
      ).length,
    };
  });
  return (
    <div className="heat">
      {values.map(({ date, n }) => (
        <i
          key={date}
          title={date + " · " + n + " activities"}
          style={
            n
              ? {
                  background: "var(--green)",
                  opacity: Math.min(1, 0.4 + n * 0.15),
                }
              : {}
          }
        />
      ))}
    </div>
  );
}
export default function Overview() {
  const { p, rows, t, day, plan, open, go, start, patch, create } = useStore();
  const [settings, show] = useState(false);
  const sessions = rows.filter(
      (r) =>
        r.kind === "Session" &&
        r.status !== "Active" &&
        !r.type?.includes("break"),
    ),
    labs = rows.filter((r) => r.kind === "Lab");
  const tasks = rows
    .filter(
      (r) =>
        r.kind === "Task" &&
        r.due === day &&
        (!r.plan || (r.plan === plan?.id && plan?.status !== "Paused")),
    )
    .sort(byDate);
  const totals = new Map<string, number>();
  for (const s of sessions)
    totals.set(s.date, (totals.get(s.date) || 0) + +s.minutes);
  const run = streak(
    [...totals].filter(([, m]) => m >= +p.minimum).map(([d]) => d),
    day,
  );
  const progress = t.progress(),
    completed = t.all.filter(done).length;
  const latest = rows
    .filter((x) => x.kind === "Event" && x.type === "Subtopic")
    .sort((a, b) => b.created.localeCompare(a.created))
    .map((x) => t.index.get(x.link))
    .find((x) => x && !done(x));
  const next =
    latest ||
    t.all.find((r) => r.status === "In progress") ||
    t.index.get(tasks.find((r) => !done(r))?.link || "") ||
    t.all.find((r) => !done(r));
  const hour = +new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    timeZone: p.zone,
    hourCycle: "h23",
  }).format(new Date());
  const startDate = plan?.start || p.start,
    end = plan?.end || p.end;
  const stats = [
    {
      label: "Overall progress",
      value: progress + "%",
      hint:
        completed +
        " of " +
        t.all.length +
        " topics" +
        (p.weighting !== "Count" ? " · " + p.weighting : ""),
      Icon: CircleDashed,
      page: 3,
    },
    {
      label: "Study time",
      value: duration(sum(sessions)) || "0m",
      hint: duration(totals.get(day) || 0) + " studied today",
      Icon: Clock3,
      page: 18,
    },
    {
      label: "Current streak",
      value: run.current + " " + (run.current === 1 ? "day" : "days"),
      hint: "Longest · " + run.longest + " days",
      Icon: Flame,
      page: 17,
    },
    {
      label: "Practical labs",
      value: labs.filter(done).length + " / " + labs.length,
      hint: "Labs completed",
      Icon: FlaskConical,
      page: 7,
    },
  ];
  const summary = overviewStats(rows, day, p);
  const sorted =
    p.layout?.split("|").filter((x) => widgets.includes(x)) || widgets;
  const hidden = p.hidden?.split("|") || [];
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );
  const lists = [
    tasks,
    t.domains,
    [],
    next ? [next] : [],
    rows.filter((x) => x.kind === "Revision" && !done(x)).sort(byDate),
    labs.filter((x) => !done(x)),
    rows.filter((x) => x.kind === "Note"),
    rows.filter((x) => x.kind === "Resource" && x.bookmark),
    rows.filter((x) => x.kind === "Task" && !done(x) && x.due < day),
    rows.filter((x) => x.kind === "Goal" && !done(x)),
    t.domains
      .slice()
      .sort(
        (a, b) =>
          t.progress(t.leaves.get(a.id)) - t.progress(t.leaves.get(b.id)),
      ),
    rows
      .filter((x) => x.kind === "Event")
      .sort((a, b) => b.created.localeCompare(a.created)),
  ];
  return (
    <motion.div
      initial={{ opacity: 0.5 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="stack dashboard"
    >
      <section className="panel hero">
        <Mountain />
        <div className="intro">
          <small>
            <CalendarDays size={15} /> {fmt(day, "long")}
          </small>
          <h1>
            Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"},{" "}
            {p.title.split(" ")[0]}
          </h1>
          <p>
            <span>{plan?.title || "Independent study"}</span>
            <b>·</b>Day {Math.max(1, days(startDate, day) + 1)} of{" "}
            {days(startDate, end) + 1}
            <b>·</b>
            {Math.abs(days(day, end))} days {day > end ? "overdue" : "left"}
          </p>
          <div className="actions">
            <button
              className="primary"
              onClick={() => (next ? open(next) : go(3))}
            >
              <Play size={15} fill="currentColor" />{" "}
              {completed || t.all.some((r) => r.status === "In progress")
                ? "Resume learning"
                : "Start learning"}
            </button>
            <button onClick={() => start()}>
              <Timer /> Study timer
            </button>
          </div>
        </div>
      </section>
      <div className="stats">
        {stats.map(({ label, value, hint, Icon, page }, i) => (
          <button key={label} className="panel stat" onClick={() => go(page)}>
            <span>
              <Icon />
              {label}
            </span>
            <strong>{value}</strong>
            <small>{hint}</small>
            {!i && (
              <svg viewBox="0 0 48 48" width="44" className="completionRing">
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="var(--line)"
                  strokeWidth="4"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="var(--green)"
                  pathLength="100"
                  strokeDasharray={progress + " 100"}
                  strokeWidth="4"
                />
              </svg>
            )}
          </button>
        ))}
      </div>
      <DndContext
        sensors={sensors}
        onDragEnd={({ active, over }) => {
          if (over) {
            const a = sorted.slice();
            a.splice(
              sorted.indexOf(String(over.id)),
              0,
              ...a.splice(sorted.indexOf(String(active.id)), 1),
            );
            void patch(p, { layout: a.join("|") });
          }
        }}
      >
        <div className="widgets">
          {sorted
            .filter((name) => !hidden.includes(name))
            .map((name) => {
              const i = widgets.indexOf(name),
                list = lists[i],
                dest = [4, 3, 18, 1, 9, 7, 8, 6, 4, 20, 17, 18][i];
              return (
                <Widget name={name} key={name}>
                  <div className="row">
                    <h2>
                      {name}
                      {i === 0 && (
                        <em>
                          {tasks.filter(done).length}/{tasks.length}
                        </em>
                      )}
                    </h2>
                    <button className="plain subtle" onClick={() => go(dest)}>
                      {i === 1 ? "View tree" : "View all"}{" "}
                      <ArrowRight size={15} />
                    </button>
                  </div>
                  {i === 0 ? (
                    <>
                      {tasks.slice(0, 5).map((r) => (
                        <TaskLine r={r} key={r.id} />
                      ))}
                      {!tasks.length && (
                        <Empty>No tasks scheduled for today.</Empty>
                      )}
                      <button
                        className="plain subtle addTask"
                        onClick={() => create("Task")}
                      >
                        <Plus /> Add task
                      </button>
                    </>
                  ) : i === 1 ? (
                    t.domains.slice(0, 4).map((d) => (
                      <div className="record-pair" key={d.id}>
                        <button
                          className="domain plain"
                          onClick={() => open(d)}
                        >
                          <DomainIcon row={d} />
                          <div>
                            <span>
                              {d.title}
                              <small>{t.progress(t.leaves.get(d.id))}%</small>
                            </span>
                            <Bar value={t.progress(t.leaves.get(d.id))} />
                          </div>
                        </button>
                        <RecordActions row={d} compact />
                      </div>
                    ))
                  ) : i === 2 ? (
                    <Heatmap />
                  ) : list.length ? (
                    list.slice(0, 4).map((r) => (
                      <div key={r.id} className="line record-pair">
                        <button
                          className="plain grow"
                          onClick={() =>
                            open(
                              r.kind === "Event"
                                ? rows.find((a) => a.id === r.link) || r
                                : r,
                            )
                          }
                        >
                          <span>{r.title}</span>
                          <small>{r.due || r.action || r.status}</small>
                          <ChevronRight size={16} />
                        </button>
                        <RecordActions row={r} compact />
                      </div>
                    ))
                  ) : (
                    <Empty>
                      {[
                        "",
                        "",
                        "",
                        "",
                        "Complete a topic to schedule its first review.",
                        "No outstanding labs.",
                        "Your study notes will appear here.",
                        "Bookmark resources for quick access.",
                        "No overdue tasks.",
                        "Set your first learning goal.",
                      ][i] || "No activity yet."}
                    </Empty>
                  )}
                </Widget>
              );
            })}
        </div>
      </DndContext>
      <section className="panel stack">
        <div className="row">
          <h2>Weekly study goal</h2>
          <button className="plain subtle" onClick={() => go(17)}>
            Progress analytics <ArrowRight size={14} />
          </button>
        </div>
        <p>
          {duration(summary.weekly)} of {p.weekly}h ·{" "}
          {t.progress(t.all.filter((x) => x.priority === "P1"))}% essentials ·{" "}
          {summary.revisions}% reviewed · {summary.score} average quiz score
        </p>
        <Bar
          value={Math.min(
            100,
            Math.round((100 * summary.weekly) / Math.max(1, +p.weekly * 60)),
          )}
        />
      </section>
      <button className="plain subtle" onClick={() => show(true)}>
        <SlidersHorizontal /> Customize dashboard
      </button>
      {settings && (
        <Dialog close={() => show(false)}>
          <h2>Dashboard widgets</h2>
          {widgets.map((name) => (
            <label className="line" key={name}>
              <input
                type="checkbox"
                checked={!hidden.includes(name)}
                onChange={() =>
                  patch(p, {
                    hidden: (hidden.includes(name)
                      ? hidden.filter((x) => x !== name)
                      : hidden.concat(name)
                    ).join("|"),
                  })
                }
              />
              {name}
            </label>
          ))}
          <button onClick={() => show(false)}>Done</button>
        </Dialog>
      )}
    </motion.div>
  );
}
