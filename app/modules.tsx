"use client";
import { useState } from "react";
import {
  Plus,
  Play,
  Check,
  Bookmark,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CalendarClock,
} from "lucide-react";
import {
  Row,
  shift,
  done,
  byDate,
  sum,
  duration,
  goal,
  days,
  fmt,
  matches,
  pct,
  gap,
} from "@/lib/model";
import { states, template } from "@/lib/fields";
import { schedule } from "@/lib/plan";
import { Table } from "./table";
import { Board } from "./tree";
import Practice from "./practice";
import {
  pages,
  modules,
  useStore,
  Bar,
  Empty,
  Dialog,
  RecordActions,
} from "./store";
import { Heatmap } from "./overview";
export default function Modules() {
  const {
    ask,
    page,
    p,
    plan,
    rows,
    day,
    t,
    open,
    start,
    complete,
    save,
    patch,
    remove,
    create,
    go,
  } = useStore();
  const [topic, topicFilter] = useState(""),
    [sort, sortBy] = useState("Schedule"),
    [q, input] = useState(""),
    [filter, set] = useState(""),
    [star, fav] = useState(false),
    [view, mode] = useState(page === 16 ? "Table" : "List"),
    [play, run] = useState<Row[]>([]),
    [preview, show] = useState<ReturnType<typeof schedule> | null>(null),
    [err, msg] = useState(""),
    [group, by] = useState(""),
    [limit, more] = useState(60);
  const k = modules[page],
    todayPage = page === 4,
    planner = page === 5,
    calendar = page === 19,
    job = k === "Job";
  const all = rows.filter(
    (x) => x.kind === k && x.type !== "Short break" && x.type !== "Long break",
  );
  const sessions = rows.filter(
    (x) =>
      x.kind === "Session" &&
      x.status !== "Active" &&
      !x.type?.includes("break") &&
      x.date === day,
  );
  const tasks = rows
    .filter(
      (x) =>
        x.kind === "Task" &&
        (!x.plan ||
          (x.plan === plan?.id && (!todayPage || plan?.status !== "Paused"))),
    )
    .sort(byDate);
  const scheduled = rows.filter(
    (x) =>
      ["Revision", "Lab", "Question"].includes(x.kind) &&
      x.due &&
      x.due <= day &&
      !done(x),
  );
  const source = todayPage
    ? [
        ...tasks.filter((x) => x.due === day || (x.due < day && !done(x))),
        ...scheduled,
      ]
    : planner
      ? tasks
      : all;
  const groupKey: Record<string, string> = {
    Flashcard: "deck",
    Note: "folder",
    Interview: "role",
    Resource: "platform",
    Lab: "platform",
    Question: "difficulty",
    Job: "company",
  };
  const list = source
    .filter(
      (r) =>
        (!topic ||
          r.link === topic ||
          t.path.get(r.link)?.some((a) => a.id === topic)) &&
        matches(r, q) &&
        (!star || r.bookmark) &&
        (!group || r[groupKey[k]] === group) &&
        (!filter ||
          r.status === filter ||
          (filter === "Due" && r.due && r.due <= day && !done(r)) ||
          (filter === "Weak" && ["Again", "Hard"].includes(r.recall))),
    )
    .sort((a, b) =>
      sort === "Title"
        ? a.title.localeCompare(b.title)
        : sort === "Latest"
          ? b.updated.localeCompare(a.updated)
          : sort === "Rating"
            ? +b.rating - +a.rating
            : Number(b.pin === "Yes") - Number(a.pin === "Yes") || byDate(a, b),
    );
  const focus = tasks.filter((x) => x.due === day);
  const practice = ["Revision", "Flashcard", "Question", "Interview"].includes(
    k,
  );
  const attempts = rows
    .filter(
      (x) =>
        (x.kind === "Attempt" && x.type === k) ||
        (x.kind === "Review" && x.type === k),
    )
    .sort((a, b) => b.updated.localeCompare(a.updated));
  const calendarItems = job
    ? all
    : rows.filter(
        (r) =>
          r.kind !== "Event" &&
          r.kind !== "Profile" &&
          (!r.plan || r.plan === plan?.id),
      );
  const stats = job
    ? all.filter((r) => r.applied).length +
      " applied · " +
      all.filter((r) => r.interview).length +
      " interviews · " +
      all.filter((x) => x.status === "Offer received").length +
      " offers"
    : k === "Session"
      ? duration(sum(all.filter((x) => x.status !== "Active"))) + " recorded"
      : practice
        ? attempts.length +
          " attempts · " +
          attempts.filter((x) => x.status === "Passed").length +
          " successful"
        : list.filter(done).length + " of " + list.length + " complete";
  const card = (r: Row) => {
    const linked = rows.find((x) => x.id === r.link);
    const overdue = r.due && r.due < day && !done(r),
      a = rows.filter((x) => x.link === r.id && x.kind === "Task");
    const n = r.kind === "Goal" ? goal(r, rows) : 0;
    return (
      <div
        className="line module-record"
        key={r.id}
        draggable={r.kind === "Task"}
        onDragStart={(e) => e.dataTransfer.setData("text/plain", r.id)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const x = tasks.find(
            (x) => x.id === e.dataTransfer.getData("text/plain"),
          );
          if (x && x !== r)
            void save([
              { ...x, due: r.due, order: r.order },
              { ...r, order: x.order },
            ]);
        }}
      >
        {["Task", "Lab", "Resource"].includes(r.kind) && (
          <button
            className={"box " + (done(r) ? "checked" : "")}
            aria-label={"Complete " + r.title}
            onClick={() => complete(r)}
          >
            {done(r) && <Check />}
          </button>
        )}
        <div className="grow">
          <button
            className="plain grow"
            style={{ paddingLeft: 0 }}
            onClick={() => open(r)}
          >
            {r.title}
          </button>
          <small
            className={
              "flex-wrap " + (overdue ? "danger" : done(r) ? "success" : "")
            }
          >
            {[
              r.company,
              r.platform,
              r.folder,
              r.deck,
              r.role,
              r.status,
              r.verification,
              r.due || r.date,
              r.minutes && duration(+r.minutes),
              r.recall,
              r.pin === "Yes" ? "Pinned" : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
          {linked && (
            <button className="plain subtle" onClick={() => open(linked)}>
              ↳ {linked.title}
            </button>
          )}
          {r.kind === "Goal" && (
            <>
              <small>
                {n.toFixed(1)} / {r.target} · {r.metric}
              </small>
              <Bar value={Math.min(100, pct(n, +r.target))} />
            </>
          )}
          {r.kind === "Job" && r.skills && (
            <small>
              Skills to develop ·{" "}
              {r.skills
                .split(",")
                .filter(
                  (s) =>
                    !rows.some(
                      (x) =>
                        x.kind === "Skill" &&
                        x.title.toLowerCase() === s.trim().toLowerCase() &&
                        !gap(x),
                    ),
                )
                .join(", ") || "None"}
            </small>
          )}
          {r.kind === "Project" && (
            <small>
              {a.filter(done).length} / {a.length} tasks
            </small>
          )}
        </div>
        <div className="actions">
          {r.kind === "Project" && (
            <button onClick={() => create("Task", { link: r.id, plan: "" })}>
              <Plus />
              Task
            </button>
          )}
          {r.url && (
            <a
              className="button"
              title="Open resource"
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => patch(r, { last: day })}
            >
              <ArrowUpRight size={15} />
            </a>
          )}
          {r.website && (
            <a
              className="button"
              href={r.website}
              target="_blank"
              rel="noopener noreferrer"
            >
              Provider ↗
            </a>
          )}
          {["Task", "Lab", "Project", "Resource"].includes(r.kind) && (
            <button
              className="plain"
              title="Study timer"
              onClick={() => start(r)}
            >
              <Play />
            </button>
          )}
          {["Question", "Revision", "Flashcard", "Interview"].includes(
            r.kind,
          ) && <button onClick={() => run([r])}>Review</button>}
          {r.kind === "Task" && (
            <button
              className="plain"
              title="Add linked note"
              onClick={() =>
                create("Note", {
                  link: r.link || r.id,
                  title: r.title + " · notes",
                })
              }
            >
              <Plus />
            </button>
          )}
          {r.kind === "Task" && (
            <button
              className="plain"
              title="Reschedule"
              onClick={async () => {
                const answer = await ask({
                  kind: "date",
                  title: "Reschedule task",
                  description: r.title,
                  date: shift(day, 1),
                  action: "Reschedule",
                });
                if (answer) void patch(r, { due: answer.value });
              }}
            >
              <CalendarClock />
            </button>
          )}
          <button
            title="Bookmark"
            className="plain"
            onClick={() => patch(r, { bookmark: r.bookmark ? "" : "1" })}
          >
            <Bookmark fill={r.bookmark ? "currentColor" : "none"} />
          </button>
          <RecordActions row={r} />
        </div>
      </div>
    );
  };
  return (
    <div className="stack">
      <div className="row">
        <div>
          <h1>{pages[page]}</h1>
          <p>
            {todayPage
              ? fmt(day, "long")
              : planner
                ? plan?.title
                : calendar
                  ? "Study and career schedule"
                  : stats}
          </p>
        </div>
        <div className="actions">
          {practice && (
            <button onClick={() => run(list)} disabled={!list.length}>
              <Play />
              {k === "Interview"
                ? "Mock interview"
                : k === "Question"
                  ? "Start quiz"
                  : "Review selection"}
            </button>
          )}
          {(todayPage || k === "Session") && (
            <button onClick={() => start()}>
              <Clock3 />
              Study timer
            </button>
          )}
          <button className="primary" onClick={() => create(k)}>
            <Plus />
            Add {k.toLowerCase()}
          </button>
        </div>
      </div>
      {todayPage && (
        <div className="panel stack">
          <h2>
            Day {days(plan?.start || p.start, day) + 1} · {plan?.title}
          </h2>
          <p>
            {duration(sum(focus))} planned · {duration(sum(sessions))} studied ·{" "}
            {duration(Math.max(0, +p.hours * 60 - sum(sessions)))} to goal
          </p>
          <Bar value={Math.min(100, pct(sum(sessions), +p.hours * 60))} />
          <div className="actions">
            <button
              onClick={() =>
                create("Note", {
                  title: "Daily review · " + day,
                  body: template("Daily learning summary"),
                })
              }
            >
              Daily review
            </button>
            <button onClick={() => go(5)}>Open planner</button>
            <button onClick={() => create("Lab", { due: day })}>Add lab</button>
            {tasks.some((x) => x.due < day && !done(x)) && (
              <button
                onClick={async () => {
                  const moved = tasks.filter((x) => x.due < day && !done(x));
                  if (
                    await ask({
                      title: "Move overdue tasks to today?",
                      description:
                        "Moving " +
                        moved.length +
                        " unfinished tasks will bring today's planned time to " +
                        duration(sum(focus) + sum(moved)) +
                        ".",
                      action: "Move tasks",
                    })
                  )
                    void save(moved.map((x) => ({ ...x, due: day })));
                }}
              >
                Carry forward
              </button>
            )}
          </div>
        </div>
      )}
      {job && (
        <section className="panel">
          <h2>Application pipeline</h2>
          <p>
            {pct(
              all.filter((x) => x.interview && x.applied).length,
              all.filter((x) => x.applied).length,
            )}
            % interview conversion
          </p>
          <div className="actions">
            {Array.from(new Set(all.map((x) => x.title))).map((s) => (
              <button key={s} onClick={() => input(s)}>
                {s} · {all.filter((x) => x.title === s).length}
              </button>
            ))}
          </div>
        </section>
      )}
      {k === "Session" && (
        <div className="panel">
          <h2>Last 52 weeks</h2>
          <Heatmap />
        </div>
      )}
      {planner && (
        <section className="panel stack">
          <div className="actions">
            <select
              aria-label="Active plan"
              value={plan?.id || ""}
              onChange={(e) => patch(p, { activePlan: e.target.value })}
            >
              <option value="">Select a plan</option>
              {all.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
            {plan && (
              <>
                <button onClick={() => open(plan)}>Edit plan</button>
                <button className="danger" onClick={() => remove([plan])}>
                  Delete plan
                </button>
                <button
                  onClick={() =>
                    patch(plan, {
                      status: plan.status === "Paused" ? "Active" : "Paused",
                    })
                  }
                >
                  {plan.status === "Paused" ? "Resume" : "Pause"}
                </button>
                <button
                  onClick={() => {
                    try {
                      show(schedule(plan, rows));
                    } catch (e) {
                      msg((e as Error).message);
                    }
                  }}
                >
                  Preview schedule
                </button>
                <button onClick={() => create("Task")}>Add task</button>
              </>
            )}
          </div>
          {plan && (
            <p>
              {plan.start} – {plan.end} · {plan.hours}h/day ·{" "}
              {tasks.filter(done).length}/{tasks.length} tasks complete
            </p>
          )}
          {err}
        </section>
      )}
      {preview && plan && (
        <Dialog close={() => show(null)}>
          <h2>Review schedule</h2>
          <p>
            {duration(preview.estimate)} requested ·{" "}
            {duration(preview.capacity)} available ·{" "}
            {preview.unscheduled.length} items partly or fully unscheduled
          </p>
          {preview.unscheduled.length > 0 && (
            <p className="danger">
              Shortfall {duration(sum(preview.unscheduled))}. Increase study
              hours, extend the end date or narrow the scope.{" "}
              {preview.unscheduled.map((x) => x.title).join(", ")}
            </p>
          )}
          <button onClick={() => show(null)}>Cancel</button>
          <button
            className="primary"
            onClick={async () => {
              if (
                (await ask({
                  title: "Apply new schedule?",
                  description:
                    "Unfinished tasks for this plan will move to the trash. Completed tasks will stay in your history.",
                  action: "Apply schedule",
                })) &&
                (await save([
                  ...tasks
                    .filter((x) => !done(x) && x.plan === plan.id)
                    .map((x) => ({ ...x, deleted: day })),
                  ...preview.tasks,
                ]))
              )
                show(null);
            }}
          >
            Apply schedule
          </button>
          {preview.tasks.map((x) => (
            <p key={x.id}>
              {x.due} · {x.title} · {x.minutes}m
            </p>
          ))}
        </Dialog>
      )}
      {!calendar && (
        <div className="actions">
          <input
            placeholder={"Search " + pages[page].toLowerCase()}
            type="search"
            value={q}
            onChange={(e) => input(e.target.value)}
          />
          <select
            aria-label="Filter status"
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">All statuses</option>
            {Array.from(
              new Set(["Due", "Weak", ...source.map((r) => r.status)]),
            ).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {[
            "Question",
            "Lab",
            "Resource",
            "Interview",
            "Revision",
            "Flashcard",
            "Note",
          ].includes(k) && (
            <select
              aria-label="Linked domain"
              value={topic}
              onChange={(e) => topicFilter(e.target.value)}
            >
              <option value="">All domains</option>
              {t.domains.map((d) => (
                <option value={d.id} key={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          )}
          <select
            aria-label="Sort"
            value={sort}
            onChange={(e) => sortBy(e.target.value)}
          >
            {[
              "Schedule",
              "Title",
              "Latest",
              ...(k === "Resource" ? ["Rating"] : []),
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {groupKey[k] && (
            <select value={group} onChange={(e) => by(e.target.value)}>
              <option value="">All · {groupKey[k]}</option>
              {[
                ...new Set(source.map((x) => x[groupKey[k]]).filter(Boolean)),
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          <button onClick={() => fav(!star)}>
            <Bookmark fill={star ? "currentColor" : "none"} />
          </button>
          {[
            "List",
            "Table",
            ...(job ? ["Board", "Calendar"] : planner ? ["Calendar"] : []),
          ].map((x) => (
            <button
              key={x}
              className={view === x ? "selected" : ""}
              onClick={() => mode(x)}
            >
              {x}
            </button>
          ))}
        </div>
      )}
      {calendar || view === "Calendar" ? (
        <Calendar list={calendarItems} />
      ) : view === "Board" ? (
        <Board list={list} states={states.Job!} />
      ) : !list.length ? (
        <div className="panel">
          <Empty>
            No matching items. Add a {k.toLowerCase()} or adjust the filters.
          </Empty>
        </div>
      ) : view === "Table" ? (
        k === "Skill" ? (
          <Skills list={list} />
        ) : (
          <Table
            list={list}
            columns={
              job
                ? [
                    "title",
                    "company",
                    "status",
                    "applied",
                    "interview",
                    "followUp",
                  ]
                : ["title", "status", "due", "minutes", "tags"]
            }
          />
        )
      ) : (
        <section className="panel">
          {list.slice(0, limit).map(card)}
          {list.length > limit && (
            <button onClick={() => more(limit + 60)}>Show more</button>
          )}
        </section>
      )}
      {practice && attempts.length > 0 && (
        <section className="panel">
          <h2>Practice history</h2>
          {attempts.slice(0, 30).map(card)}
        </section>
      )}
      {play.length > 0 && <Practice items={play} close={() => run([])} />}
    </div>
  );
}
function Skills({ list }: { list: Row[] }) {
  const { t, rows, open } = useStore();
  return (
    <section className="panel scroll">
      <table>
        <thead>
          <tr>
            {[
              "Skill",
              "Self / target",
              "Gap",
              "Theory",
              "Practice",
              "Quiz",
              "Projects",
              "Next step",
              "Actions",
            ].map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((r) => {
            const a = t.leaves.get(r.link) || [],
              ids = new Set([r.link, ...a.map((x) => x.id)]),
              related = rows.filter((x) => ids.has(x.link)),
              questions = related.filter((x) => x.kind === "Question"),
              attempts = rows.filter(
                (x) =>
                  x.kind === "Attempt" &&
                  questions.some((q) => q.id === x.link),
              );
            return (
              <tr key={r.id}>
                <td>
                  <button className="plain" onClick={() => open(r)}>
                    {r.title}
                  </button>
                </td>
                <td>
                  {r.level} / {r.target}
                </td>
                <td>{gap(r)}</td>
                <td>{t.progress(a, (x) => !!x.check0)}%</td>
                <td>
                  {t.progress(
                    a.filter((x) => !x.na3 || !x.na4),
                    (x) => !!x.check3 || !!x.check4,
                  )}
                  %
                </td>
                <td>
                  {attempts.length
                    ? Math.round(sum(attempts, "score") / attempts.length) + "%"
                    : "—"}
                </td>
                <td>
                  {
                    related.filter(
                      (x) => x.kind === "Project" && x.status !== "Template",
                    ).length
                  }
                </td>
                <td>
                  {gap(r)
                    ? a.find((x) => !done(x))?.title || "Practice independently"
                    : "Review evidence"}
                </td>
                <td className="action-cell">
                  <RecordActions row={r} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
function Calendar({ list }: { list: Row[] }) {
  const { day, p, open, patch, create } = useStore(),
    [date, set] = useState(day),
    [view, mode] = useState("Month");
  const month = date.slice(0, 8) + "01",
    week = (d: string) =>
      shift(
        d,
        -((new Date(d).getUTCDay() + (p.weekStart === "Sunday" ? 0 : 6)) % 7),
      ),
    start =
      view === "Month" ? week(month) : view === "Week" ? week(date) : date;
  const events = list.flatMap((r) =>
    ["date", "due", "interview", "followUp", "expiry", "start"]
      .filter((k) => r[k])
      .map((k) => ({ r, k, date: r[k] })),
  );
  function move(n: number) {
    if (view === "Month") {
      const x = new Date(month);
      x.setUTCMonth(x.getUTCMonth() + n);
      set(x.toISOString().slice(0, 10));
    } else set(shift(date, n * (view === "Week" ? 7 : 1)));
  }
  return (
    <div className="stack">
      <div className="actions">
        <button onClick={() => move(-1)}>
          <ChevronLeft />
        </button>
        <input
          type="date"
          value={date}
          onChange={(e) => set(e.target.value || day)}
        />
        <button onClick={() => move(1)}>
          <ChevronRight />
        </button>
        {["Day", "Week", "Month", "Agenda"].map((v) => (
          <button
            key={v}
            className={view === v ? "selected" : ""}
            onClick={() => mode(v)}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="scroll">
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              view === "Day" || view === "Agenda"
                ? "1fr"
                : "repeat(7,minmax(125px,1fr))",
            gap: 4,
          }}
        >
          {Array.from(
            {
              length:
                view === "Month"
                  ? 42
                  : view === "Week"
                    ? 7
                    : view === "Agenda"
                      ? 90
                      : 1,
            },
            (_, i) => shift(start, i),
          ).map((d) => {
            const items = events.filter((x) => x.date === d);
            if (!items.length && view === "Agenda") return null;
            return (
              <section
                className="panel"
                style={{
                  minHeight: 104,
                  padding: 8,
                  borderColor: d === day ? "var(--ink)" : "",
                }}
                key={d}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const [id, k] = e.dataTransfer
                      .getData("text/plain")
                      .split("|"),
                    x = events.find((a) => a.r.id === id && a.k === k);
                  if (x) void patch(x.r, { [x.k]: d });
                }}
              >
                <button
                  className="plain"
                  onClick={() => create("Task", { due: d })}
                >
                  {fmt(d)} <Plus size={12} />
                </button>
                {items.map(({ r, k }) => (
                  <div key={r.id + k} className="calendar-record">
                    <button
                      style={{
                        fontSize: 12,
                        width: "100%",
                        marginBottom: 4,
                        overflowWrap: "anywhere",
                      }}
                      className={done(r) ? "success" : ""}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", r.id + "|" + k)
                      }
                      onClick={() => open(r)}
                    >
                      {r.title} · {k}
                    </button>
                    <RecordActions row={r} compact />
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
