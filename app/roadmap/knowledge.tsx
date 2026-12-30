import { useState, useDeferredValue } from "react";
import {
  ChevronDown,
  ChevronRight,
  Check,
  Plus,
  SlidersHorizontal,
  Search,
  Info,
  ArrowUpRight,
} from "lucide-react";
import { useStore, Mark } from "../store";
import { priorities, difficulties, statuses, done } from "@/lib/model";
import { type Branch, count } from "./model";
import { useAtlas, Glyph, Meter, Stats } from "./shared";

export function Knowledge({
  visual,
}: {
  visual: (nodes: Branch[], q: string) => React.ReactNode;
}) {
  const { model, inspect, tone, install } = useAtlas(),
    { t, open, complete } = useStore();
  const [query, type] = useState(""),
    q = useDeferredValue(query.trim()),
    [filters, set] = useState<Record<string, string>>({}),
    [more, toggle] = useState(false),
    [all, expand] = useState(false),
    [over, change] = useState<Record<string, boolean>>({}),
    [focus, pick] = useState("");
  const filtered = !!(
    q || Object.entries(filters).some(([k, v]) => k !== "prereq" && v)
  );
  function filter(b: Branch, matched = false): Branch[] {
    const match =
      matched ||
      !q ||
      [b.title, b.row?.title].some((v) =>
        v?.toLowerCase().includes(q.toLowerCase()),
      );
    const children = b.children.flatMap((c) => filter(c, match));
    const ok = b.items.some(
      (r) =>
        (!filters.hide || !done(r)) &&
        (!filters.essential || r.priority === "P1") &&
        ["priority", "difficulty", "status"].every(
          (k) => !filters[k] || r[k] === filters[k],
        ),
    );
    return children.length ||
      (!b.children.length &&
        match &&
        (ok ||
          !["hide", "essential", "priority", "difficulty", "status"].some(
            (k) => filters[k],
          )))
      ? [{ ...b, children }]
      : [];
  }
  const nodes = model.categories
    .filter((c) => !filters.cat || filters.cat === c.id)
    .flatMap((c) => (filtered ? filter(c) : [c]));
  function reset() {
    set({});
    type("");
    change({});
    expand(false);
  }
  function tree(b: Branch, root = false): React.ReactNode {
    const parent = !!b.children.length,
      show = over[b.id] ?? (all || filtered),
      r = b.row,
      single = r && b.items.length === 1 && b.items[0].id === r.id,
      prereq = t.index.get(r?.prerequisite || "");
    const title = <Mark title={b.title} q={q} />;
    return (
      <li key={b.id} style={root ? tone(b.id) : undefined}>
        <div className={root ? "ra-branch" : "ra-leaf"}>
          {parent && single && (
            <button
              className="ra-check"
              aria-label={(done(r) ? "Reopen " : "Complete ") + b.title}
              aria-pressed={done(r)}
              onClick={() => complete(r)}
            >
              {done(r) && <Check size={14} />}
            </button>
          )}
          {parent ? (
            <button
              className="ra-node"
              aria-expanded={show}
              aria-label={(show ? "Collapse " : "Expand ") + b.title}
              onClick={() => {
                change({ ...over, [b.id]: !show });
                pick(b.cat);
              }}
            >
              {root && <Glyph cat={b.id} />}
              <span>{title}</span>
              <Meter items={b.items} compact={!root} />
              {show ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
          ) : (
            <>
              {single && (
                <button
                  className="ra-check"
                  aria-label={(done(r) ? "Reopen " : "Complete ") + b.title}
                  aria-pressed={done(r)}
                  onClick={() => complete(r)}
                >
                  {done(r) && <Check size={14} />}
                </button>
              )}
              <button
                className="plain ra-title"
                onClick={() => (r ? open(r) : inspect(b))}
              >
                {title}
              </button>
              {b.missing ? (
                <button
                  className="plain"
                  title="Add to curriculum"
                  aria-label={"Add " + b.title}
                  onClick={() => install([b])}
                >
                  <Plus size={16} />
                  Add
                </button>
              ) : b.excluded ? (
                <small>Excluded</small>
              ) : (
                r && <small>{r.priority}</small>
              )}
            </>
          )}
          {!root && (
            <button
              className="plain"
              title={"Details for " + b.title}
              onClick={() => inspect(b)}
            >
              <Info size={15} />
            </button>
          )}
        </div>
        {filters.prereq && r && (
          <small>
            {prereq ? (
              <button className="plain" onClick={() => open(prereq)}>
                Requires {prereq.title} ↗
              </button>
            ) : (
              "No prerequisite recorded"
            )}
          </small>
        )}
        {show && parent && <ul>{b.children.map((x) => tree(x))}</ul>}
      </li>
    );
  }
  const target = nodes.find((n) => n.id === focus) || nodes[0];
  const graph = visual(nodes, q);
  return (
    <>
      <div className="ra-row ra-search">
        <label>
          <Search size={16} />
          <input
            type="search"
            aria-label="Search roadmap"
            placeholder="Search domains and topics"
            value={query}
            onChange={(e) => {
              type(e.target.value);
              change({});
            }}
          />
        </label>
        <button aria-expanded={more} onClick={() => toggle(!more)}>
          <SlidersHorizontal /> Filters
        </button>
        {!graph &&
          ["Expand all", "Collapse all"].map((v, i) => (
            <button
              key={v}
              onClick={() => {
                expand(!i);
                change(
                  i ? Object.fromEntries(nodes.map((n) => [n.id, false])) : {},
                );
              }}
            >
              {v}
            </button>
          ))}
        {filtered && <button onClick={reset}>Clear</button>}
      </div>
      {more && (
        <div className="ra-row ra-filter">
          {Object.entries({
            priority: priorities,
            difficulty: difficulties,
            status: statuses,
            cat: model.categories.map((c) => c.id),
          }).map(([k, opts]) => (
            <select
              aria-label={"Roadmap " + k}
              key={k}
              value={filters[k] || ""}
              onChange={(e) => {
                change({});
                set({ ...filters, [k]: e.target.value });
              }}
            >
              <option value="">
                All{" "}
                {k === "cat"
                  ? "specializations"
                  : k === "priority"
                    ? "priorities"
                    : k === "status"
                      ? "statuses"
                      : "difficulties"}
              </option>
              {opts.map((v) => (
                <option key={v} value={v}>
                  {k === "cat" ? model.lookup.get(v)?.title : v}
                </option>
              ))}
            </select>
          ))}
          {Object.entries({
            hide: "Hide completed",
            essential: "Essentials only",
            prereq: "Show prerequisites",
          }).map(([k, v]) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={!!filters[k]}
                onChange={(e) =>
                  set({ ...filters, [k]: e.target.checked ? "1" : "" })
                }
              />
              {v}
            </label>
          ))}
        </div>
      )}
      {!nodes.length ? (
        <p>No matching topics. Try clearing a filter.</p>
      ) : (
        graph || (
          <div className="ra-split">
            <div className="ra-directory">
              <div className="ra-root">CYBERSECURITY</div>
              <ul>{nodes.map((n) => tree(n, true))}</ul>
            </div>
            {target && (
              <div className="ra-side" style={tone(target.id)}>
                <div className="ra-heading">
                  <Glyph cat={target.id} />
                  <h3>{target.title}</h3>
                </div>
                <p>{target.desc}</p>
                <Stats items={target.items} />
                <div className="ra-gridbars">
                  {target.children.map((b) => (
                    <button key={b.id} onClick={() => inspect(b)}>
                      <span>{b.title}</span>
                      <small>
                        {count(b.items)}/{b.items.length}
                      </small>
                    </button>
                  ))}
                </div>
                <button onClick={() => inspect(target)}>
                  Explore branch <ArrowUpRight />
                </button>
                <small>
                  Counts reflect tracked topics. Add a missing topic to include
                  it in your curriculum.
                </small>
              </div>
            )}
          </div>
        )
      )}
    </>
  );
}
export function Directory() {
  const { model, inspect, tone } = useAtlas();
  const [cat, pick] = useState("1");
  const active = model.lookup.get(cat) || model.categories[0];
  return (
    <>
      <div className="ra-row">
        {model.categories.map((b) => (
          <button
            key={b.id}
            title={b.title}
            aria-label={b.title}
            aria-pressed={active.id === b.id}
            style={tone(b.id)}
            onClick={() => pick(b.id)}
          >
            <Glyph cat={b.id} size={16} />
            {b.title.split(" — ")[0]}
          </button>
        ))}
      </div>
      <div className="ra-grid">
        {active.children.map((b) => (
          <button
            key={b.id}
            className="ra-card"
            style={tone(active.id)}
            onClick={() => inspect(b)}
          >
            <small>
              {b.id.startsWith("extra") ? "Existing curriculum" : b.id}{" "}
              <ArrowUpRight size={14} />
            </small>
            <strong>{b.title}</strong>
            <Meter items={b.items} />
            <small>
              {b.children
                .slice(0, 3)
                .map((c) => c.title)
                .join(" · ")}
            </small>
          </button>
        ))}
      </div>
    </>
  );
}
