import {
  createContext,
  useContext,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  BookOpen,
  Shield,
  ShieldCheck,
  Cloud,
  ScanSearch,
  Scale,
  Orbit,
  CodeXml,
  Waypoints,
  Flag,
  Plus,
  Check,
  ChevronRight,
  X,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Target,
} from "lucide-react";
import { Dialog, useStore } from "../store";
import { done, type Row } from "@/lib/model";
import {
  type Atlas,
  type Branch,
  classes,
  type Settings,
  count,
  defaults,
  practice,
  theory,
} from "./model";

export const sections = [
  "Roadmap Overview",
  "Cybersecurity Knowledge Tree",
  "Complete Domain-wise Roadmap",
  "T-Shaped Cybersecurity Learning Model",
  "Cybersecurity Domain Relationships",
  "Correct Learning Sequence",
  "Thirty-Day Accelerated Roadmap",
  "Twelve-Month Professional Roadmap",
  "Cybersecurity Career Paths",
  "Cybersecurity Tools Ecosystem",
  "Learning Resources",
  "Personal Progress and Skill Coverage",
];
export function jump(n: number) {
  document.getElementById("atlas-" + n)?.scrollIntoView({ block: "start" });
}
export const icons = [
  BookOpen,
  Target,
  Shield,
  Waypoints,
  CodeXml,
  Cloud,
  ScanSearch,
  Scale,
  Orbit,
  Flag,
  ShieldCheck,
];
export function hue(cat: string, pref?: Settings): CSSProperties {
  const [, , bg, border, accent] = classes[+cat - 1] || classes[0],
    hex = pref?.colors[cat],
    custom = hex && /^#[0-9a-f]{6}$/i.test(hex);
  return {
    "--pigment": custom ? hex : accent,
    "--a":
      "light-dark(color-mix(in srgb,var(--pigment) 57%,#121212),var(--pigment))",
    "--b":
      "light-dark(color-mix(in srgb,var(--pigment) 52%,white)," +
      (custom ? "color-mix(in srgb,var(--a) 32%,#141414)" : border) +
      ")",
    "--d":
      "light-dark(color-mix(in srgb,var(--pigment) 11%,white)," +
      (custom ? "color-mix(in srgb,var(--a) 9%,#101010)" : bg) +
      ")",
  } as CSSProperties;
}
export const label = (k: string) => classes[+k - 1]?.[1] || "Custom";
export function Section({
  n,
  children,
  action,
  caption,
}: {
  n: number;
  children: ReactNode;
  action?: ReactNode;
  caption?: string;
}) {
  return (
    <section className="ra-section" id={"atlas-" + n}>
      <div className="ra-heading">
        <span className="ra-num">{String(n).padStart(2, "0")}</span>
        <h2>{sections[n - 1]}</h2>
        {action}
      </div>
      {caption && <p>{caption}</p>}
      {children}
    </section>
  );
}
export const Context = createContext<{
  model: Atlas;
  pref: Settings;
  update: (v: Partial<Settings>) => Promise<boolean>;
  inspect: (b?: Branch) => void;
  install: (bs: Branch[]) => Promise<void>;
  tone: (k: string) => CSSProperties;
}>(null!);
export const useAtlas = () => useContext(Context);
export function Glyph({ cat, size = 19 }: { cat: string; size?: number }) {
  const { pref } = useAtlas(),
    Icon = icons[+pref.icons[cat]] || icons[+cat - 1] || Flag;
  return <Icon size={size} aria-hidden />;
}
export function Meter({
  items,
  compact = false,
}: {
  items: Row[];
  compact?: boolean;
}) {
  const { t } = useStore();
  const pct = t.progress(items);
  return (
    <span className="ra-meter">
      {!compact && (
        <span>
          {count(items)} / {items.length}
        </span>
      )}
      <strong>{items.length ? pct + "%" : "—"}</strong>
      <span className="ra-track">
        <span style={{ width: pct + "%" }} />
      </span>
    </span>
  );
}
export function Course({ row }: { row: Row }) {
  const { open, complete } = useStore();
  const { inspect } = useAtlas();
  return (
    <div className="ra-course">
      <button
        aria-pressed={done(row)}
        aria-label={(done(row) ? "Reopen " : "Complete ") + row.title}
        onClick={() => complete(row)}
        className="ra-check"
      >
        {done(row) && <Check size={14} />}
      </button>
      <button
        className="plain"
        onClick={() => {
          inspect();
          open(row);
        }}
      >
        {row.title}
        <ChevronRight size={14} />
      </button>
    </div>
  );
}
export function Courses({ items }: { items: Row[] }) {
  const [limit, more] = useState(12);
  return (
    <div className="ra-courses">
      {items.slice(0, limit).map((r) => (
        <Course key={r.id} row={r} />
      ))}
      {items.length > limit && (
        <button onClick={() => more(limit + 30)}>
          Show more · {items.length - limit} remaining
        </button>
      )}
    </div>
  );
}
export function Chips({ ids }: { ids: string[] }) {
  const { model, inspect, tone } = useAtlas();
  return (
    <div className="ra-row">
      {ids.map((id) => {
        const b = model.lookup.get(id);
        return (
          b && (
            <button
              key={id}
              style={tone(b.cat)}
              className="ra-chip"
              onClick={() => inspect(b)}
            >
              {b.title} <ChevronRight size={13} />
            </button>
          )
        );
      })}
    </div>
  );
}
export function Stats({ items }: { items: Row[] }) {
  const { t } = useStore();
  return (
    <small>
      {items.length
        ? count(items) +
          " / " +
          items.length +
          " done · Theory " +
          t.progress(items, theory) +
          "% · Practice " +
          t.progress(items, practice) +
          "%"
        : "No tracked topics yet"}
    </small>
  );
}
export function Detail({ b }: { b: Branch }) {
  const { model, inspect, install, tone, pref, update } = useAtlas(),
    { t, open, create, rows, notify } = useStore();
  const [bind, setBind] = useState("");
  const domain = model.domains.find(
      (a) => b.id === a.id || b.id.startsWith(a.id + "-"),
    ),
    source =
      b.row?.kind === "Domain"
        ? b.row
        : t.domains.find((d) => +d.number === b.source);
  const related = rows.filter(
    (x) =>
      x.kind === "Resource" &&
      x.link &&
      (x.link === source?.id || b.items.some((r) => r.id === x.link)),
  );
  function collect(branch: Branch): Branch[] {
    return branch.missing ? [branch] : branch.children.flatMap(collect);
  }
  const missing = Array.from(
    new Map(collect(b).map((x) => [x.key, x])).values(),
  );
  function edit(row: Row) {
    inspect();
    open(row);
  }
  return (
    <Dialog close={() => inspect()}>
      <div className="ra-detail" style={tone(b.cat)}>
        <div className="ra-heading">
          <Glyph cat={b.cat} />
          <h2>{b.title}</h2>
          <button
            className="plain"
            aria-label="Close details"
            onClick={() => inspect()}
          >
            <X />
          </button>
        </div>
        <p>{b.desc || b.row?.description || domain?.title || label(b.cat)}</p>
        <Stats items={b.items} />
        {b.row && (
          <button onClick={() => edit(b.row!)}>Open curriculum record</button>
        )}
        {source && (
          <button onClick={() => edit(source)}>Edit {source.title}</button>
        )}
        {b.id === domain?.id && (
          <label>
            Roadmap branch
            <select
              value={pref.assigned[b.id] || b.cat}
              onChange={(e) =>
                update({
                  assigned: { ...pref.assigned, [b.id]: e.target.value },
                })
              }
            >
              {model.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {b.key && (
          <details open={b.missing}>
            <summary>
              {b.missing
                ? "Link an existing topic"
                : "Change topic association"}
            </summary>
            <label>
              Learning topic
              <select value={bind} onChange={(e) => setBind(e.target.value)}>
                <option value="">Choose a topic</option>
                {t.all.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} · {t.index.get(r.parent)?.title}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={!bind}
              onClick={async () => {
                if (
                  await update({
                    bindings: { ...pref.bindings, [b.key!]: bind },
                  })
                ) {
                  inspect();
                  notify("Topic linked");
                }
              }}
            >
              Link topic
            </button>
          </details>
        )}
        {b.children.length > 0 && <Chips ids={b.children.map((x) => x.id)} />}
        {missing.length > 0 && (
          <button onClick={() => install(missing)}>
            <Plus />
            Add {missing.length} missing{" "}
            {missing.length === 1 ? "topic" : "topics"}
          </button>
        )}
        {b.excluded && (
          <p>
            Excluded by your curriculum settings or in the archive or trash.
          </p>
        )}
        {source && (
          <div className="ra-row">
            {(["Topic", "Subtopic"] as const).map((k) => (
              <button
                key={k}
                onClick={() => {
                  inspect();
                  create(k, {
                    parent:
                      k === "Subtopic" && b.row?.kind === "Topic"
                        ? b.row.id
                        : source.id,
                  });
                }}
              >
                + {k}
              </button>
            ))}
            <button
              onClick={() => {
                inspect();
                create("Resource", { link: source.id });
              }}
            >
              Link resource
            </button>
          </div>
        )}
        {related.length > 0 && (
          <div className="ra-row">
            {related.map((r) => (
              <button key={r.id} onClick={() => edit(r)}>
                {r.title}
              </button>
            ))}
          </div>
        )}
        <Courses items={b.items} />
      </div>
    </Dialog>
  );
}
export function Personalize({ close }: { close: () => void }) {
  const { model, pref, update, install } = useAtlas(),
    { ask, create } = useStore();
  const [draft, set] = useState(pref),
    [key, pick] = useState(model.categories[0].id);
  const b = model.lookup.get(key)!;
  const order = draft.order.length
    ? Array.from(
        new Set([...draft.order, ...model.categories.map((c) => c.id)]),
      ).filter((k) => model.lookup.has(k))
    : model.categories.map((c) => c.id);
  const i = order.indexOf(key);
  function move(delta: number) {
    const list = [...order];
    list.splice(i, 1);
    list.splice(i + delta, 0, key);
    set({ ...draft, order: list });
  }
  return (
    <Dialog close={close}>
      <div className="ra-detail">
        <div className="ra-heading">
          <SlidersHorizontal />
          <h2>Personalize roadmap</h2>
          <button className="plain" aria-label="Close settings" onClick={close}>
            <X />
          </button>
        </div>
        <label>
          Category
          <select value={key} onChange={(e) => pick(e.target.value)}>
            {order.map((k) => (
              <option key={k} value={k}>
                {draft.names[k] || model.lookup.get(k)?.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Display name
          <input
            value={draft.names[key] ?? b.title}
            onChange={(e) =>
              set({
                ...draft,
                names: { ...draft.names, [key]: e.target.value },
              })
            }
          />
        </label>
        <label>
          Description
          <textarea
            value={draft.descriptions[key] ?? b.desc ?? ""}
            onChange={(e) =>
              set({
                ...draft,
                descriptions: { ...draft.descriptions, [key]: e.target.value },
              })
            }
          />
        </label>
        <div className="ra-row">
          <label>
            Accent
            <input
              type="color"
              value={draft.colors[key] || classes[+key - 1]?.[4] || "#7894b5"}
              onChange={(e) =>
                set({
                  ...draft,
                  colors: { ...draft.colors, [key]: e.target.value },
                })
              }
            />
          </label>
          <button
            aria-label="Move category up"
            disabled={i === 0}
            onClick={() => move(-1)}
          >
            <ArrowUp />
          </button>
          <button
            aria-label="Move category down"
            disabled={i === order.length - 1}
            onClick={() => move(1)}
          >
            <ArrowDown />
          </button>
        </div>
        <div className="ra-row">
          {icons.map((Icon, j) => (
            <button
              key={j}
              aria-label={"Choose icon " + (j + 1)}
              aria-pressed={+(draft.icons[key] ?? +key - 1) === j}
              onClick={() =>
                set({ ...draft, icons: { ...draft.icons, [key]: String(j) } })
              }
            >
              <Icon />
            </button>
          ))}
        </div>
        <div className="ra-row">
          <button
            className="primary"
            onClick={async () => {
              if (await update(draft)) close();
            }}
          >
            Save layout
          </button>
          <button onClick={close}>Cancel</button>
        </div>
        <hr />
        <p>
          Use curriculum records to add branches, change priorities and move
          topics. Open a domain’s details to move it between roadmap branches.
        </p>
        <div className="ra-row">
          <button
            onClick={() => {
              close();
              create("Category", { roadmapCustom: "1" });
            }}
          >
            + Category
          </button>
          <button
            onClick={() => {
              close();
              create("Domain", { parent: b.row?.id || "" });
            }}
          >
            + Domain
          </button>
        </div>
        <details>
          <summary>{model.missing.size} topics available to add</summary>
          <p>Review these additions before changing curriculum totals.</p>
          <div className="ra-scroll">
            {Array.from(model.missing.values(), (m) => (
              <div key={m.id}>{m.title}</div>
            ))}
          </div>
          <button
            disabled={!model.missing.size}
            onClick={() => install(Array.from(model.missing.values()))}
          >
            Add missing topics
          </button>
        </details>
        <button
          className="danger"
          onClick={async () => {
            if (
              (await ask({
                title: "Reset roadmap layout?",
                description:
                  "Restore the default branches, milestones and T-shaped model. Keep all records, topic links, interests and study history.",
                action: "Reset layout",
                danger: true,
              })) &&
              (await update({
                ...defaults,
                interests: pref.interests,
                bindings: pref.bindings,
              }))
            )
              close();
          }}
        >
          Reset roadmap layout
        </button>
      </div>
    </Dialog>
  );
}
