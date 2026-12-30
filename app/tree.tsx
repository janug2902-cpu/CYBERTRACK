"use client";
import { useState, useDeferredValue } from "react";
import {
  DndContext,
  useDraggable,
  useDroppable,
  PointerSensor,
  useSensor,
  useSensors,
  KeyboardSensor,
} from "@dnd-kit/core";
import {
  Plus,
  ChevronRight,
  ChevronDown,
  GripVertical,
  Check,
  SlidersHorizontal,
  Bookmark,
  Trash2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import {
  Row,
  Kind,
  done,
  statuses,
  difficulties,
  priorities,
  matches,
  levels,
  checkTree,
} from "@/lib/model";
import { views } from "@/lib/fields";
import {
  useStore,
  DomainIcon,
  Bar,
  Mark,
  pages,
  Empty,
  RecordActions,
} from "./store";
import { Table } from "./table";
import dynamic from "next/dynamic";
const AtlasTab = dynamic(() => import("./roadmap"), {
  loading: () => <div className="skeleton" aria-label="Loading roadmap" />,
});
const atlasLabel = "ChatGPT Roadmap";
export default function Tree() {
  const {
    ask,
    p,
    page,
    t,
    all,
    rows,
    open,
    create,
    day,
    save,
    remove,
    notify,
  } = useStore();
  const [view, set] = useState(
      page === 1 ? "Focus" : page === 2 ? "Domains" : p.view || "Tree",
    ),
    [q, input] = useState(""),
    [filter, f] = useState<Record<string, string>>({}),
    [more, show] = useState(false),
    [depth, expand] = useState(1),
    [overrides, toggle] = useState<Record<string, boolean>>({}),
    [selection, pick] = useState<string[]>([]),
    [limit, moreRows] = useState(100),
    [focus, zoom] = useState("");
  const search = useDeferredValue(q),
    filtered = !!search || Object.values(filter).some(Boolean);
  const controls: Record<string, string[]> = {
    priority: priorities,
    status: statuses,
    difficulty: difficulties,
    level: ["0", "1", "2", "3", "4", "5"],
    theory: ["Done", "Pending"],
    practical: ["Done", "Pending"],
    revision: ["Due", "Reviewed"],
    bookmark: ["Yes"],
    overdue: ["Yes"],
    completed: ["Hide"],
  };
  const domain =
    (t.index.has(filter.domain) ? filter.domain : "") ||
    (view === "Focus" ? t.domains[0]?.id : "");
  const list = t.ordered.filter((x) => {
    if (
      domain &&
      x.id !== domain &&
      !t.path.get(x.id)?.some((a) => a.id === domain)
    )
      return false;
    if (search && !matches(x, search)) return false;
    return Object.entries(filter).every(
      ([k, v]) =>
        !v ||
        k === "domain" ||
        (k === "bookmark"
          ? !!x.bookmark
          : k === "overdue"
            ? x.due && x.due < day && !done(x)
            : k === "completed"
              ? !done(x)
              : k === "theory"
                ? !!x.check0 === (v === "Done")
                : k === "practical"
                  ? !!(x.check3 || x.check4) === (v === "Done")
                  : k === "revision"
                    ? rows.some(
                        (a) =>
                          a.kind === "Revision" &&
                          a.link === x.id &&
                          (v === "Due" ? a.due <= day : !!a.last),
                      )
                    : x[k] === v),
    );
  });
  const allowed = new Set(
    list.flatMap((x) => [x.id, ...(t.path.get(x.id) || []).map((a) => a.id)]),
  );
  const visible = t.ordered.filter(
    (x) =>
      allowed.has(x.id) &&
      (!domain ||
        x.id === domain ||
        t.path.get(x.id)?.some((a) => a.id === domain)) &&
      (filtered ||
        t.path
          .get(x.id)
          ?.every((a, i) => overrides[a.id] ?? i < depth + (domain ? 1 : 0))),
  );
  const chosen = t.ordered.filter((x) => selection.includes(x.id));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );
  async function bulk(props: Record<string, string>) {
    if (
      props.status === "Completed" &&
      !(await ask({
        title: "Mark selection complete?",
        description:
          "This updates the completion status of " +
          chosen.length +
          " selected records.",
        action: "Mark complete",
      }))
    )
      return;
    if (await save(chosen.map((x) => ({ ...x, ...props })))) pick([]);
  }
  function reorder(x: Row, y: Row, inside = false) {
    if (x === y) return;
    const changed = {
      ...x,
      parent: inside ? y.id : y.parent,
      order: inside ? String(Date.now()) : y.order,
    };
    try {
      checkTree(all.map((a) => (a.id === x.id ? changed : a)));
    } catch {
      notify("Incompatible or circular move");
      return;
    }
    const peers = (t.children.get(changed.parent) || []).filter((a) => a !== x);
    const index =
      peers.indexOf(y) + (x.parent === y.parent && +x.order < +y.order ? 1 : 0);
    peers.splice(inside ? peers.length : index, 0, changed);
    void save(peers.map((a, i) => ({ ...a, order: String(i) })));
  }
  async function merge() {
    const [a, b] = chosen;
    if (
      !a ||
      !b ||
      a.kind !== b.kind ||
      a.parent !== b.parent ||
      !(await ask({
        title: "Merge records?",
        description:
          "Move the notes, children and links from “" +
          b.title +
          "” to “" +
          a.title +
          "”, then archive “" +
          b.title +
          "”.",
        action: "Merge records",
      }))
    )
      return;
    void save([
      {
        ...a,
        description: [a.description, b.description].join("\n"),
        notes: [a.notes, b.notes].join("\n"),
      },
      { ...b, archived: day },
      ...rows
        .filter((r) => r.parent === b.id || r.link === b.id)
        .map((r) => ({
          ...r,
          parent: r.parent === b.id ? a.id : r.parent,
          link: r.link === b.id ? a.id : r.link,
        })),
    ]);
    pick([]);
  }
  const center = t.index.get(focus),
    graph = (center ? t.children.get(center.id) : t.children.get("")) || [];
  return (
    <div className="stack">
      <div className="row">
        <div>
          <h1>{pages[page]}</h1>
          <p>
            {t.domains.length} domains · {t.all.length} learning items ·{" "}
            {t.progress()}% complete
          </p>
        </div>
        <div className="actions">
          {(["Domain", "Topic", "Subtopic"] as Kind[]).map((k) => (
            <button
              key={k}
              className={k === "Domain" ? "primary" : ""}
              onClick={() =>
                create(k, domain && k !== "Domain" ? { parent: domain } : {})
              }
            >
              <Plus />
              {k}
            </button>
          ))}
        </div>
      </div>
      <div
        className="tabs"
        style={page === 2 ? { flexWrap: "wrap" } : undefined}
      >
        {(page === 2 ? [...views, atlasLabel] : views).map((v) => (
          <button
            className={view === v ? "selected" : ""}
            aria-pressed={page === 2 ? view === v : undefined}
            key={v}
            onClick={() => set(v)}
          >
            {v}
          </button>
        ))}
      </div>
      {view === atlasLabel && page === 2 ? (
        <AtlasTab />
      ) : (
        <>
          <div className="actions">
            <input
              type="search"
              placeholder="Search the curriculum"
              value={q}
              onChange={(e) => input(e.target.value)}
            />
            <select
              aria-label="Domain"
              value={domain}
              onChange={(e) => f({ ...filter, domain: e.target.value })}
            >
              <option value="">All domains</option>
              {t.domains.map((d) => (
                <option value={d.id} key={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
            <button onClick={() => show(!more)}>
              <SlidersHorizontal />
              Filters
            </button>
            <button
              onClick={() => {
                f({});
                input("");
              }}
            >
              Clear
            </button>
          </div>
          {more && (
            <div className="actions">
              {Object.entries(controls).map(([k, opts]) => (
                <select
                  key={k}
                  aria-label={k}
                  value={filter[k] || ""}
                  onChange={(e) => f({ ...filter, [k]: e.target.value })}
                >
                  <option value="">{k}</option>
                  {opts.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ))}
            </div>
          )}
          {chosen.length > 0 && (
            <div className="actions">
              <button onClick={() => pick([])}>
                {chosen.length} selected ×
              </button>
              {[statuses, priorities].map((a, i) => (
                <select
                  key={i}
                  value=""
                  onChange={(e) =>
                    bulk({ [i ? "priority" : "status"]: e.target.value })
                  }
                >
                  <option value="">{i ? "Priority" : "Status"}</option>
                  {a.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ))}
              <button onClick={() => remove(chosen)}>
                <Trash2 />
                Delete selected
              </button>
              {chosen.length === 2 && (
                <button
                  disabled={
                    chosen[0]?.kind !== chosen[1]?.kind ||
                    chosen[0]?.parent !== chosen[1]?.parent
                  }
                  onClick={merge}
                >
                  Merge siblings
                </button>
              )}
            </div>
          )}
          {view === "Domains" ? (
            <div className="cards">
              {t.domains
                .filter((d) => allowed.has(d.id))
                .map((d) => (
                  <section className="panel stack" key={d.id}>
                    <div className="row">
                      <DomainIcon row={d} />
                      <RecordActions row={d} />
                    </div>
                    <h2>{d.title}</h2>
                    <small>
                      {t.leaves.get(d.id)?.length} topics ·{" "}
                      {t.progress(t.leaves.get(d.id))}%
                    </small>
                    <Bar value={t.progress(t.leaves.get(d.id))} />
                    <button
                      onClick={() => {
                        f({ ...filter, domain: d.id });
                        set("Focus");
                        expand(2);
                      }}
                    >
                      Explore <ChevronRight />
                    </button>
                  </section>
                ))}
            </div>
          ) : view === "Table" ? (
            <Table
              list={list}
              columns={[
                "title",
                "kind",
                "priority",
                "difficulty",
                "minutes",
                "level",
                "status",
              ]}
            />
          ) : view === "Board" ? (
            <Board list={list} states={statuses} />
          ) : view === "Graph" ? (
            <section className="panel stack">
              <div className="actions">
                <button onClick={() => zoom("")}>Cybersecurity</button>
                {center &&
                  [...(t.path.get(center.id) || []), center].map((x) => (
                    <button key={x.id} onClick={() => zoom(x.id)}>
                      {x.title}
                    </button>
                  ))}
              </div>
              <svg
                width="100%"
                viewBox={"0 0 800 " + Math.max(140, graph.length * 50)}
              >
                {graph.map((x, i) => (
                  <g
                    key={x.id}
                    onClick={() => zoom(x.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <path
                      d={
                        "M250 " +
                        Math.max(70, graph.length * 25) +
                        " C390 " +
                        Math.max(70, graph.length * 25) +
                        " 360 " +
                        (25 + i * 50) +
                        " 490 " +
                        (25 + i * 50)
                      }
                      stroke="var(--dim)"
                      fill="none"
                    />
                    <circle
                      cx={490}
                      cy={25 + i * 50}
                      r={6}
                      fill={done(x) ? "var(--green)" : "currentColor"}
                    />
                    <text x={505} y={30 + i * 50} fill="currentColor">
                      {x.title.slice(0, 40)}
                    </text>
                  </g>
                ))}
                <text
                  x={10}
                  y={Math.max(70, graph.length * 25)}
                  fill="currentColor"
                >
                  {center?.title.slice(0, 30) || "Cybersecurity"}
                </text>
              </svg>
              {center && (
                <div className="row">
                  <button onClick={() => open(center)}>
                    Open {center.title}
                  </button>
                  <RecordActions row={center} />
                </div>
              )}
            </section>
          ) : (
            <section className="panel">
              <div className="actions">
                <button
                  onClick={() => {
                    expand(101);
                    toggle({});
                  }}
                >
                  Expand all
                </button>
                <button
                  onClick={() => {
                    expand(0);
                    toggle({});
                  }}
                >
                  Collapse all
                </button>
                <select
                  value={depth}
                  aria-label="Expand depth"
                  onChange={(e) => {
                    expand(+e.target.value);
                    toggle({});
                  }}
                >
                  {[0, 1, 2, 3, 4, 101].map((x) => (
                    <option key={x} value={x}>
                      {x === 101 ? "All levels" : "Depth " + x}
                    </option>
                  ))}
                </select>
                <button onClick={() => pick(list.map((x) => x.id))}>
                  Select results
                </button>
              </div>
              <small className="my-3">
                Drag onto a title to nest, or onto the row to reorder.
              </small>
              <div
                className="scroll"
                onKeyDown={(e) => {
                  if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                    e.preventDefault();
                    const buttons = Array.from(
                      e.currentTarget.querySelectorAll<HTMLButtonElement>(
                        ".node .grow",
                      ),
                    );
                    buttons[
                      buttons.indexOf(
                        document.activeElement as HTMLButtonElement,
                      ) + (e.key === "ArrowUp" ? -1 : 1)
                    ]?.focus();
                  }
                }}
              >
                <DndContext
                  sensors={sensors}
                  onDragEnd={({ active, over }) => {
                    if (over) {
                      const id = String(over.id);
                      reorder(
                        t.index.get(String(active.id))!,
                        t.index.get(id.replace("in:", ""))!,
                        id.startsWith("in:"),
                      );
                    }
                  }}
                >
                  {visible.slice(0, limit).map((x) => {
                    const level = Math.max(
                        0,
                        (t.path.get(x.id)?.length || 0) - (domain ? 1 : 0),
                      ),
                      expanded = filtered || (overrides[x.id] ?? level < depth);
                    return (
                      <Node
                        key={x.id}
                        {...{ x, expanded, level, search }}
                        selected={selection.includes(x.id)}
                        outline={view === "Outline"}
                        select={() =>
                          pick(
                            selection.includes(x.id)
                              ? selection.filter((id) => id !== x.id)
                              : [...selection, x.id],
                          )
                        }
                        toggle={() =>
                          toggle({ ...overrides, [x.id]: !expanded })
                        }
                        move={(n) => {
                          const a = t.children.get(x.parent)!;
                          const y = a[a.indexOf(x) + n];
                          if (y) reorder(x, y);
                        }}
                      />
                    );
                  })}
                </DndContext>
              </div>
              {visible.length > limit && (
                <button onClick={() => moreRows(limit + 100)}>
                  Show more · {visible.length - limit} remaining
                </button>
              )}
              {!visible.length && <Empty>No topics match these filters.</Empty>}
            </section>
          )}
        </>
      )}
    </div>
  );
}
function Node({
  x,
  level,
  expanded,
  search,
  outline,
  selected,
  select,
  toggle,
  move,
}: {
  x: Row;
  level: number;
  expanded: boolean;
  search: string;
  outline: boolean;
  selected: boolean;
  select: () => void;
  toggle: () => void;
  move: (n: number) => void;
}) {
  const { t, open, complete, create } = useStore(),
    { setNodeRef: handle, attributes, listeners } = useDraggable({ id: x.id }),
    { isOver: overRow, setNodeRef: rowRef } = useDroppable({ id: x.id }),
    { isOver: overTitle, setNodeRef: titleRef } = useDroppable({
      id: "in:" + x.id,
    });
  const kids = t.children.get(x.id)?.length;
  return (
    <div
      className={"line node " + (overRow ? "drop" : "")}
      style={{ paddingLeft: Math.min(160, level * 18) }}
      ref={rowRef}
      onContextMenu={(e) => {
        e.preventDefault();
        open(x);
      }}
    >
      <button
        className="plain subtle"
        title="Move"
        ref={handle}
        {...listeners}
        {...attributes}
      >
        <GripVertical />
      </button>
      {!outline && (
        <input
          type="checkbox"
          aria-label={"Select " + x.title}
          checked={selected}
          onChange={select}
        />
      )}
      {kids ? (
        <button
          className="plain"
          aria-label={"Expand " + x.title}
          aria-expanded={expanded}
          onClick={toggle}
        >
          {expanded ? <ChevronDown /> : <ChevronRight />}
        </button>
      ) : (
        <button
          className={"box " + (done(x) ? "checked" : "")}
          aria-label={"Complete " + x.title}
          onClick={() => complete(x)}
        >
          {done(x) && <Check />}
        </button>
      )}
      <button
        className={"plain grow " + (overTitle ? "drop" : "")}
        ref={titleRef}
        onClick={() => open(x)}
      >
        <Mark title={x.title} q={search} />
        {x.bookmark && <Bookmark size={13} />}
      </button>
      {selected && (
        <>
          <button onClick={() => move(-1)}>
            <ArrowUp />
          </button>
          <button onClick={() => move(1)}>
            <ArrowDown />
          </button>
        </>
      )}
      {!outline && (
        <>
          <em>{kids ? x.kind : x.priority}</em>
          <small className={done(x) ? "success" : ""}>
            {kids ? t.progress(t.leaves.get(x.id)) + "%" : x.status}
          </small>
        </>
      )}
      <button
        className="plain"
        title={"Add inside " + x.title}
        onClick={() =>
          create((levels[levels.indexOf(x.kind) + 1] || "Subtopic") as Kind, {
            parent: x.id,
          })
        }
      >
        <Plus />
      </button>
      <RecordActions row={x} />
    </div>
  );
}
export function Board({ list, states }: { list: Row[]; states: string[] }) {
  const { open, patch } = useStore();
  return (
    <div className="board">
      {Array.from(new Set([...states, ...list.map((x) => x.status)])).map(
        (s) => (
          <section
            key={s}
            className="panel"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const r = list.find(
                (x) => x.id === e.dataTransfer.getData("text/plain"),
              );
              if (r) void patch(r, { status: s });
            }}
          >
            <h3>
              {s} <em>{list.filter((x) => x.status === s).length}</em>
            </h3>
            {list
              .filter((x) => x.status === s)
              .map((x) => (
                <div
                  draggable
                  onDragStart={(e) =>
                    e.dataTransfer.setData("text/plain", x.id)
                  }
                  className="line board-record"
                  key={x.id}
                >
                  <button className="plain grow" onClick={() => open(x)}>
                    {x.title}
                  </button>
                  <RecordActions row={x} compact />
                </div>
              ))}
          </section>
        ),
      )}
    </div>
  );
}
