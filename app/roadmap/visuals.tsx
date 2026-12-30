import {
  useId,
  useRef,
  useState,
  useLayoutEffect,
  type ReactNode,
} from "react";
import {
  ChevronRight,
  Minus,
  Plus,
  Maximize,
  Minimize,
  RotateCcw,
  Scan,
  ArrowRight,
  Check,
} from "lucide-react";
import { useStore } from "../store";
import { type Branch, defaults, count } from "./model";
import { useAtlas, Glyph, label, Chips, Stats } from "./shared";

export function Canvas({
  children,
  width,
  height,
  center = width / 2,
  scene = "",
}: {
  children: ReactNode;
  width: number;
  height: number;
  center?: number;
  scene?: string;
}) {
  const view = useRef<HTMLDivElement>(null),
    start = useRef<number[] | null>(null),
    [zoom, scale] = useState(1),
    [full, fullscreen] = useState(false);
  function reset(fit = false) {
    const el = view.current;
    if (!el) return;
    scale(
      fit
        ? Math.min(
            (el.clientWidth - 4) / width,
            (el.clientHeight - 4) / height,
            1,
          )
        : 1,
    );
    el.scrollTo(
      fit ? 0 : center - el.clientWidth / 2,
      fit ? 0 : (height - el.clientHeight) / 2,
    );
  }
  useLayoutEffect(() => {
    const el = view.current;
    if (el)
      el.scrollTo(center - el.clientWidth / 2, (height - el.clientHeight) / 2);
  }, [center, height, scene]);
  return (
    <div
      className={"ra-canvas" + (full ? " ra-full" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") fullscreen(false);
      }}
    >
      <div className="ra-row">
        <button
          title="Zoom out"
          onClick={() => scale(Math.max(0.1, zoom - 0.15))}
        >
          <Minus />
        </button>
        <button
          title="Zoom in"
          onClick={() => scale(Math.min(2.5, zoom + 0.15))}
        >
          <Plus />
        </button>
        <button title="Fit to screen" onClick={() => reset(true)}>
          <Scan />
        </button>
        <button title="Reset view" onClick={() => reset()}>
          <RotateCcw />
        </button>
        <button
          title={full ? "Exit fullscreen" : "Fullscreen"}
          onClick={() => fullscreen(!full)}
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
        <small>{Math.round(zoom * 100)}% · Drag to pan</small>
      </div>
      <div
        className="ra-view"
        ref={view}
        tabIndex={0}
        role="region"
        aria-label="Diagram viewport"
        onPointerDown={(e) => {
          if (
            e.pointerType === "touch" ||
            (e.target as Element).closest("button")
          )
            return;
          const el = e.currentTarget;
          el.setPointerCapture(e.pointerId);
          start.current = [e.clientX, e.clientY, el.scrollLeft, el.scrollTop];
        }}
        onPointerMove={(e) => {
          if (start.current) {
            const [x, y, l, t] = start.current;
            e.currentTarget.scrollTo(l + x - e.clientX, t + y - e.clientY);
          }
        }}
        onLostPointerCapture={() => (start.current = null)}
      >
        <div
          style={{
            width: width * zoom,
            height: height * zoom,
            margin: "auto",
            overflow: "hidden",
          }}
        >
          <div
            className="ra-board"
            style={{ width, height, transform: "scale(" + zoom + ")" }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
export function Graph({
  nodes,
  mind,
  q,
}: {
  nodes: Branch[];
  mind: boolean;
  q: string;
}) {
  const { tone, inspect } = useAtlas(),
    { t } = useStore();
  const [trail, select] = useState<string[]>([]);
  let list = nodes,
    root: Branch | undefined;
  const path: Branch[] = [];
  for (const id of trail) {
    const next: Branch | undefined = list.find((b) => b.id === id);
    if (!next) break;
    root = next;
    path.push(next);
    list = next.children;
  }
  const radial = mind && list.length <= 12;
  const radius = Math.max(335, list.length * 39);
  const width = radial ? radius * 2 + 238 : 740,
    height = radial ? 586 : Math.max(525, list.length * 94 + 30),
    cx = radial ? width / 2 : 151,
    cy = height / 2;
  const points = list.map((b, i) => {
    const a = (2 * Math.PI * i) / list.length - Math.PI / 2;
    return {
      b,
      x: radial ? cx + radius * Math.cos(a) : 555,
      y: radial ? cy + 232 * Math.sin(a) : 60 + i * 94,
    };
  });
  return (
    <>
      <div className="ra-row">
        <button onClick={() => select([])}>Cybersecurity</button>
        {path.map((b, i) => (
          <button key={b.id} onClick={() => select(trail.slice(0, i + 1))}>
            {b.title}
          </button>
        ))}
        {root && (
          <button onClick={() => select(trail.slice(0, -1))}>
            Collapse branch
          </button>
        )}
      </div>
      <Canvas width={width} height={height} center={cx} scene={root?.id}>
        <svg width={width} height={height} aria-hidden>
          {points.map(({ b, x, y }) => (
            <path
              key={b.id}
              style={tone(b.cat)}
              stroke="var(--a)"
              opacity=".68"
              fill="none"
              strokeWidth="1.5"
              d={
                radial
                  ? "M" +
                    cx +
                    " " +
                    cy +
                    " Q" +
                    cx +
                    " " +
                    (cy + (y - cy) * 0.65) +
                    " " +
                    x +
                    " " +
                    y
                  : "M151 " + cy + " H330 V" + y + " H555"
              }
            />
          ))}
        </svg>
        <button
          className="ra-center"
          style={{ left: cx, top: cy }}
          onClick={() => (root ? inspect(root) : select([]))}
        >
          {root?.title || "CYBERSECURITY"}
        </button>
        {points.map(({ b, x, y }) => (
          <div
            key={b.id}
            className="ra-box"
            style={{
              ...tone(b.cat),
              left: x,
              top: y,
              width: radial ? 200 : 316,
            }}
          >
            <button onClick={() => inspect(b)}>
              <Glyph cat={b.cat} size={16} />
              <span>
                {radial && !root && b.cat.length === 1 ? label(b.cat) : b.title}
                <small>
                  {b.items.length
                    ? t.progress(b.items) + "% complete"
                    : b.excluded
                      ? "Excluded"
                      : "View topic"}
                </small>
              </span>
            </button>
            {b.children.length > 0 && (
              <button
                aria-label={"Explore " + b.title}
                onClick={() => select([...path.map((a) => a.id), b.id])}
              >
                <ChevronRight />
              </button>
            )}
          </div>
        ))}
      </Canvas>
      {q && (
        <small>
          Matching branches are shown. Select an arrow to explore the next
          level.
        </small>
      )}
    </>
  );
}
const areas: Record<string, string> = {
  "2": "Red Team",
  "3": "Blue Team",
  "6": "Cloud",
  "8": "GRC",
  "7": "Forensics",
  "4": "Purple Team",
  "1.2": "Networking",
  "5.4": "IAM",
  "9.4": "AI Security",
  "3.8": "Incident Response",
  "5.6": "Security Architecture",
  "5.1": "Application Security",
  "6.6": "DevSecOps",
  "1": "Core Foundations",
  "9": "Advanced Security",
};
export function TShape() {
  const { model, pref, update, inspect } = useAtlas(),
    { t } = useStore();
  const [more, expand] = useState(false),
    [stats, show] = useState(false),
    [editing, edit] = useState(false);
  const cfg = pref.custom ? pref : defaults;
  const broad = more
    ? Array.from(
        new Set([...cfg.breadth, "4", "1.2", "5.4", "9.4", "3.8", "5.6"]),
      )
    : cfg.breadth;
  function cell(id: string, deep = false) {
    const b = model.lookup.get(id);
    if (!b) return null;
    const pct = t.progress(b.items);
    return (
      <button key={id} title={pct + "% completed"} onClick={() => inspect(b)}>
        {deep && id === "2" ? "VAPT" : areas[id] || b.title}
        {stats && <small>{pct}%</small>}
        {b.items.length > 0 && count(b.items) === b.items.length && (
          <Check size={15} />
        )}
      </button>
    );
  }
  return (
    <>
      <div className="ra-row">
        <h3>The T-Shaped Cybersecurity Professional</h3>
        <button aria-pressed={more} onClick={() => expand(!more)}>
          {more ? "Compact" : "Expand breadth"}
        </button>
        <button aria-pressed={stats} onClick={() => show(!stats)}>
          Progress
        </button>
        <button onClick={() => edit(!editing)}>Personalize</button>
        <button onClick={() => update({ custom: !pref.custom })}>
          {pref.custom ? "Use default" : "Use personal model"}
        </button>
      </div>
      {editing && (
        <div className="ra-panel">
          <h3>Choose broad areas</h3>
          <div className="ra-row">
            {Object.entries(areas).map(([id, name]) => (
              <button
                key={id}
                aria-pressed={pref.breadth.includes(id)}
                disabled={
                  pref.breadth.length === 1 && pref.breadth.includes(id)
                }
                onClick={() => {
                  expand(false);
                  update({
                    custom: true,
                    breadth: pref.breadth.includes(id)
                      ? pref.breadth.filter((k) => k !== id)
                      : [...pref.breadth, id],
                  });
                }}
              >
                {name}
              </button>
            ))}
          </div>
          <h3>Deep expertise</h3>
          <div className="ra-row">
            {pref.specialties.map((k, i) => (
              <select
                key={i}
                aria-label={"Specialization " + (i + 1)}
                value={k}
                onChange={(e) =>
                  update({
                    custom: true,
                    specialties: pref.specialties.map((x, j) =>
                      i === j ? e.target.value : x,
                    ),
                  })
                }
              >
                {[
                  ...model.categories,
                  ...model.domains.filter((d) => !d.id.startsWith("extra")),
                ].map((d) => (
                  <option
                    key={d.id}
                    value={d.id}
                    disabled={pref.specialties.includes(d.id) && k !== d.id}
                  >
                    {d.id === "2" ? "VAPT" : d.title}
                  </option>
                ))}
              </select>
            ))}
          </div>
        </div>
      )}
      <div className="ra-t">
        <strong>Broad knowledge across cybersecurity</strong>
        <div className="ra-wide">{broad.map((k) => cell(k))}</div>
        <div className="ra-deep">
          <h3>Deep Expertise</h3>
          {cfg.specialties.map((k) => cell(k, true))}
        </div>
      </div>
      <div className="ra-pair">
        <div className="ra-panel">
          <h3>Broad Knowledge</h3>
          <p>
            Understand the language and decisions of other teams. Breadth helps
            collaboration without implying mastery of every discipline.
          </p>
          <Stats items={model.by(cfg.breadth)} />
        </div>
        <div className="ra-panel">
          <h3>Deep Expertise</h3>
          <p>
            Build independent judgment through practice, evidence and review in
            your chosen disciplines.
          </p>
          <Stats items={model.by(cfg.specialties)} />
        </div>
      </div>
    </>
  );
}
const ecosystem = ["2", "3", "4", "5", "6", "6.6", "7", "8", "1"];
const edges = [
  ["2", "3", "Assessment findings inform detection opportunities"],
  ["3", "4", "Detection gaps and defensive telemetry"],
  ["2", "4", "Authorized simulation findings"],
  ["4", "3", "Improved detection rules"],
  ["4", "2", "Validated security controls"],
  ["5", "6.6", "Security requirements and automated checks"],
  ["6.6", "6", "Secure infrastructure and deployment"],
  ["3", "7", "Incident evidence"],
  ["7", "3", "Investigation findings and indicators"],
  ["8", "*", "Policy, risk and compliance requirements"],
  ["1", "*", "Technical prerequisites"],
];
const ecoName = (k: string) =>
  (
    ({
      "*": "All domains",
      "6.6": "DevSecOps",
      "6": "Cloud Security",
      "5": "Application Security",
      "7": "Digital Forensics",
      "1": "Core Foundations",
    }) as Record<string, string>
  )[k] || label(k);
export function Relationships() {
  const [selected, pick] = useState(0),
    [from, to, msg] = edges[selected],
    { model, tone, inspect } = useAtlas();
  const marker = useId();
  const pos = (id: string) => {
    const a = (2 * Math.PI * ecosystem.indexOf(id)) / 9 - Math.PI / 2;
    return [450 + 330 * Math.cos(a), 294 + 237 * Math.sin(a)];
  };
  const [x, y] = pos(from);
  return (
    <>
      <div className="ra-row">
        <select
          aria-label="Select relationship"
          value={selected}
          onChange={(e) => pick(+e.target.value)}
        >
          {edges.map(([a, b], i) => (
            <option key={i} value={i}>
              {ecoName(a)} → {ecoName(b)}
            </option>
          ))}
        </select>
        <strong>{msg}</strong>
      </div>
      <Canvas width={900} height={590}>
        <svg width="900" height="590">
          <defs>
            <marker
              id={marker}
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path fill="currentColor" d="M0 0 L6 3 L0 6 Z" />
            </marker>
          </defs>
          {ecosystem.map((k) => {
            const [u, v] = pos(k);
            return (
              <line
                key={k}
                x1={450}
                y1={294}
                x2={u}
                y2={v}
                stroke="#777"
                opacity=".48"
              />
            );
          })}
          {ecosystem
            .filter((k) => k !== from && (k === to || to === "*"))
            .map((k) => {
              const [u, v] = pos(k),
                dx = u - x,
                dy = v - y,
                d = Math.min(
                  0.45,
                  Math.min(91 / Math.abs(dx), 34 / Math.abs(dy)),
                );
              return (
                <line
                  key={k}
                  x1={x}
                  y1={y}
                  x2={u - dx * d}
                  y2={v - dy * d}
                  stroke="currentColor"
                  strokeWidth={2}
                  markerEnd={"url(#" + marker + ")"}
                />
              );
            })}
        </svg>
        <div className="ra-center" style={{ left: 450, top: 294 }}>
          Cybersecurity Ecosystem
        </div>
        {ecosystem.map((k) => {
          const [u, v] = pos(k);
          return (
            <button
              key={k}
              className="ra-eco"
              aria-pressed={from === k || to === k || to === "*"}
              style={{ ...tone(k[0]), left: u, top: v }}
              onClick={() => inspect(model.lookup.get(k))}
            >
              {ecoName(k)}
            </button>
          );
        })}
      </Canvas>
      <div className="ra-row">
        <span>Explore</span>
        <Chips ids={to === "*" ? [from] : [from, to]} />
        <ArrowRight size={14} />
        <button onClick={() => pick((selected + 1) % edges.length)}>
          Next relationship
        </button>
      </div>
    </>
  );
}
