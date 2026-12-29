"use client";
import { studyEvidence, estimate, overviewStats } from "@/lib/study";
import { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar as Column,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  RadarChart,
  Radar,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
} from "recharts";
import { done, shift, sum, group, pct, days, duration } from "@/lib/model";
import { useStore, Empty, Bar, RecordActions } from "./store";

export default function Insights() {
  const { t, day, rows, p, plan, open } = useStore(),
    [range, set] = useState("30"),
    [start, from] = useState(shift(day, -29)),
    [end, to] = useState(day);
  const inRange = (d: string) => !!d && start <= d && d <= end;
  const events = rows.filter((r) =>
      inRange(r.date || r.completed || r.applied),
    ),
    sessions = events.filter(
      (x) =>
        x.kind === "Session" &&
        x.status !== "Active" &&
        !x.type?.includes("break"),
    );
  const slots = group(sessions, "date"),
    reviews = events.filter((x) => x.kind === "Review"),
    attempts = events.filter(
      (x) => x.kind === "Attempt" && x.type === "Question",
    );
  const completed = t.all.filter((x) => done(x) && inRange(x.completed)),
    finished = t.all.filter(done);
  const period = Math.max(0, days(start, end) + 1) || 0,
    interval = period > 366 ? 30 : period > 60 ? 7 : 1;
  const data = Array.from(
    { length: Math.min(500, Math.ceil(period / interval)) },
    (_, i) => {
      const a = shift(start, i * interval),
        b = shift(a, interval),
        within = (d: string) => d >= a && d < b;
      const quizzes = attempts.filter((x) => within(x.date));
      return {
        date: a.slice(5),
        Studied: +(sum(sessions.filter((x) => within(x.date))) / 60).toFixed(2),
        Planned: +(
          sum(rows.filter((x) => x.kind === "Task" && within(x.due))) / 60
        ).toFixed(2),
        Completions: completed.filter((x) => within(x.completed)).length,
        Score: quizzes.length
          ? Math.round(sum(quizzes, "score") / quizzes.length)
          : undefined,
        Target: plan
          ? Math.round(
              t.all.length *
                Math.max(
                  0,
                  Math.min(
                    1,
                    (days(plan.start, a) + 1) /
                      (days(plan.start, plan.end) + 1),
                  ),
                ),
            )
          : undefined,
        Actual: finished.filter((x) => x.completed <= a).length,
      };
    },
  );
  const radar = rows
    .filter((x) => x.kind === "Skill")
    .map((x) => ({
      name: x.title.slice(0, 12),
      Current: +x.level,
      Target: +x.target,
    }));
  const evidence = studyEvidence(rows, t, sessions, attempts);
  const stats = overviewStats(rows, day, p),
    forecast = estimate(day, finished, t.all.length - finished.length);
  const mistakes = Array.from(
    group(
      attempts.filter((x) => !done(x)),
      "link",
    ),
  ).filter(([, rs]) => rs.length > 1);
  const metrics = [
    ["Syllabus · " + p.weighting, t.progress() + "%"],
    [
      "Domains complete",
      t.domains.filter((x) => t.progress(t.leaves.get(x.id)) === 100).length +
        " / " +
        t.domains.length,
    ],
    ["Main topics", t.ordered.filter((x) => x.kind === "Topic").length],
    ["Completed leaves", finished.length + " / " + t.all.length],
    ["In progress", t.all.filter((x) => x.status === "In progress").length],
    ["Remaining", t.all.length - finished.length],
    [
      "Theory",
      t.progress(
        t.all.filter((x) => !x.na0),
        (x) => !!x.check0,
      ) + "%",
    ],
    [
      "Practical",
      t.progress(
        t.all.filter((x) => !x.na3 || !x.na4),
        (x) => !!x.check3 || !!x.check4,
      ) + "%",
    ],
    [
      "Revision checkpoint",
      t.progress(
        t.all.filter((x) => !x.na7),
        (x) => !!x.check7,
      ) + "%",
    ],
    [
      "Overdue revisions",
      rows.filter((x) => x.kind === "Revision" && x.due < day && !done(x))
        .length,
    ],
    [
      "P1 essentials",
      t.progress(t.all.filter((x) => x.priority === "P1")) + "%",
    ],
    ["Weekly goal", duration(stats.weekly) + " / " + p.weekly + "h"],
  ];
  const activity = [
    ["Study time", duration(sum(sessions))],
    ["Active days", slots.size],
    [
      "Average session",
      sessions.length ? duration(sum(sessions) / sessions.length) : "—",
    ],
    ["Topics completed", completed.length],
    ["Reviews", reviews.length],
    [
      "Good / easy",
      reviews.length
        ? pct(reviews.filter(done).length, reviews.length) + "%"
        : "—",
    ],
    [
      "Average score",
      attempts.length
        ? Math.round(sum(attempts, "score") / attempts.length) + "%"
        : "—",
    ],
    [
      "Correct answers",
      attempts.length
        ? pct(attempts.filter(done).length, attempts.length) + "%"
        : "—",
    ],
  ];
  function values(a: (string | number)[][]) {
    return (
      <div className="stats">
        {a.map(([name, val]) => (
          <div key={name} className="panel stat">
            <small>{name}</small>
            <h2>{val}</h2>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="stack">
      <h1>Progress analytics</h1>
      <p>Current syllabus and checkpoints</p>
      {forecast && (
        <p>
          Estimated finish · {forecast} at your recent pace. Based on up to 30
          days of activity.
        </p>
      )}
      {values(metrics)}
      <div className="actions">
        <h2>Activity</h2>
        <select
          value={range}
          onChange={(e) => {
            const n = e.target.value;
            set(n);
            if (n !== "Custom") {
              to(day);
              from(
                n === "All"
                  ? events
                      .concat(rows)
                      .map((x) => x.date || x.completed || day)
                      .sort()[0]
                  : shift(day, 1 - +n),
              );
            }
          }}
        >
          {["1", "7", "30", "90", "All", "Custom"].map((n) => (
            <option key={n} value={n}>
              {n === "1" ? "Today" : +n ? "Last " + n + " days" : n}
            </option>
          ))}
        </select>
        <input
          aria-label="From"
          type="date"
          value={start}
          onChange={(e) => {
            set("Custom");
            from(e.target.value);
          }}
        />
        <input
          aria-label="To"
          type="date"
          value={end}
          onChange={(e) => {
            set("Custom");
            to(e.target.value);
          }}
        />
      </div>
      {values(activity)}
      {!sessions.length && !completed.length && (
        <Empty>
          Record a study session or complete a topic to begin your trends.
        </Empty>
      )}
      <div className="grid2">
        {[
          ["Study hours", "Studied", "Planned"],
          ["Topics completed", "Completions"],
          ["Assessment scores", "Score"],
          ["Syllabus pace · linear target", "Actual", "Target"],
        ].map(([label, a, b]) => (
          <section key={label} className="panel stack">
            <h2>{label}</h2>
            <small>
              {a} {b ? "· " + b + " in gray" : ""} · {interval} day buckets
            </small>
            <ResponsiveContainer width="100%" height={185}>
              <BarChart data={data}>
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis dataKey="date" fontSize={10} />
                <YAxis width={34} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: "var(--rail)",
                    borderColor: "var(--line)",
                  }}
                  cursor={{ fill: "var(--hover)" }}
                />
                <Column dataKey={a} fill="var(--green)" />
                {b && <Column dataKey={b} fill="var(--dim)" />}
              </BarChart>
            </ResponsiveContainer>
          </section>
        ))}
        <section className="panel">
          <h2>Skill profile</h2>
          <small>Self-rating vs target</small>
          <ResponsiveContainer width="100%" height={390}>
            <RadarChart data={radar} outerRadius="66%">
              <PolarGrid stroke="var(--line)" />
              <PolarAngleAxis dataKey="name" fontSize={10} />
              <PolarRadiusAxis domain={[0, 5]} />
              <Radar dataKey="Target" stroke="var(--dim)" fill="transparent" />
              <Radar
                dataKey="Current"
                stroke="var(--green)"
                fill="var(--green)"
                fillOpacity={0.22}
              />
            </RadarChart>
          </ResponsiveContainer>
        </section>
        <section className="panel">
          <h2>Completion breakdown</h2>
          {["priority", "difficulty", "level"].map((k) => (
            <div key={k}>
              {Array.from(group(t.all, k)).map(([name, a]) => (
                <div key={name} className="line">
                  <span>
                    {k === "level" ? "Level " : ""}
                    {name}
                  </span>
                  {a.filter(done).length} / {a.length}
                  <em>{t.progress(a)}%</em>
                </div>
              ))}
            </div>
          ))}
        </section>
      </div>
      <div className="grid2">
        <section className="panel">
          <h2>Study by month</h2>
          {Array.from(
            group(
              sessions.map((x) => ({ ...x, month: x.date.slice(0, 7) })),
              "month",
            ),
          ).map(([month, a]) => (
            <div className="line" key={month}>
              {month}
              <small>{duration(sum(a))}</small>
            </div>
          ))}
          {!sessions.length && <Empty>No recorded hours yet.</Empty>}
        </section>
        <section className="panel">
          <h2>Repeated mistakes</h2>
          {mistakes.map(([id, rs]) => (
            <div className="line record-pair" key={id}>
              <button
                className="plain grow"
                onClick={() => open(rows.find((x) => x.id === id) || rs[0])}
              >
                {rs[0].title} <em>{rs.length} missed</em>
              </button>
              <RecordActions
                row={rows.find((x) => x.id === id) || rs[0]}
                compact
              />
            </div>
          ))}
          {!mistakes.length && (
            <Empty>No repeated mistakes in this period.</Empty>
          )}
        </section>
        <section className="panel">
          <h2>Time by session type</h2>
          {Array.from(group(sessions, "type")).map(([type, rs]) => (
            <div className="line" key={type || "Manual"}>
              {type || "Manual"}
              <small>{duration(sum(rs))}</small>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>Topic evidence</h2>
          {t.all
            .filter((x) => evidence.has(x.id))
            .map((x) => (
              <div className="line record-pair" key={x.id}>
                <button className="plain grow" onClick={() => open(x)}>
                  {x.title}
                  <small>{duration(evidence.get(x.id)!.minutes)}</small>
                </button>
                <RecordActions row={x} compact />
              </div>
            ))}
        </section>
      </div>
      <section className="panel">
        <h2>Domain progress</h2>
        {t.domains.map((d) => {
          const a = t.leaves.get(d.id) || [],
            ev = evidence.get(d.id);
          return (
            <div key={d.id} className="record-pair">
              <button className="domain plain" onClick={() => open(d)}>
                <div>
                  <span>
                    {d.title}
                    <small>
                      {ev?.attempts.length
                        ? "Score " +
                          Math.round(
                            sum(ev.attempts, "score") / ev.attempts.length,
                          ) +
                          "% · "
                        : ""}
                      {duration(ev?.minutes || 0)} · {t.progress(a)}%
                    </small>
                  </span>
                  <Bar value={t.progress(a)} />
                </div>
              </button>
              <RecordActions row={d} />
            </div>
          );
        })}
      </section>
      <div className="grid2">
        {[
          "Job",
          "Project",
          "Certification",
          "Interview",
          "Lab",
          "Revision",
        ].map((k) => (
          <section className="panel" key={k}>
            <h2>{k} pipeline</h2>
            {Array.from(
              group(
                rows.filter((r) => r.kind === k),
                "status",
              ),
            ).map(([s, a]) => (
              <div className="line" key={s}>
                {s}
                <em>{a.length}</em>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
