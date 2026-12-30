import { useState } from "react";
import { done, type Row } from "@/lib/model";
import { useStore } from "../store";
import { defaults, skill, theory, practice, count } from "./model";
import { Section, Stats, useAtlas, Glyph, label } from "./shared";

export function Progress() {
  const { model, inspect, tone, pref, update } = useAtlas(),
    { t, rows, day } = useStore();
  const [compare, show] = useState(true),
    [filter, set] = useState("");
  const cfg = pref.custom ? pref : defaults;
  const reviews = rows.filter((x) => x.kind === "Revision");
  const reviewed = new Set(reviews.filter((r) => r.last).map((r) => r.link)),
    late = new Set(
      reviews
        .filter((r) => r.due && r.due < day && !done(r))
        .map((r) => r.link),
    );
  const cats = Array.from({ length: 9 }, (_, i) =>
    model.lookup.get(String(i + 1))!,
  );
  const point = (i: number, s: number) => {
    const a = (i * Math.PI * 2) / 9 - Math.PI / 2;
    return [250 + 130 * s * Math.cos(a), 200 + 130 * s * Math.sin(a)];
  };
  const polygon = (level: (i: number) => number) =>
    cats.map((c, i) => point(i, level(i) / 5).join(",")).join(" ");
  const metrics = ["Coverage", "Theory", "Practice", "Revision"],
    checks = [
      done,
      theory,
      practice,
      (r: Row) => !!r.check7 || reviewed.has(r.id),
    ];
  return (
    <Section
      n={12}
      caption="Completion uses your curriculum weighting and exclusions. Practical work uses checkpoints. Proficiency is the average of your topic ratings on a scale of 0–5."
    >
      <div className="ra-pair">
        {[
          ["Broad knowledge", cfg.breadth],
          ["Deep specialization", cfg.specialties],
        ].map(([title, ids]) => (
          <div key={String(title)} className="ra-panel">
            <h3>{title}</h3>
            <Stats items={model.by(ids as string[])} />
          </div>
        ))}
      </div>
      <div className="ra-pair">
        <div className="ra-panel">
          <h3>Overall coverage · {t.progress()}%</h3>
          {model.categories.map((b) => (
            <button
              key={b.id}
              className="ra-progress"
              style={tone(b.id)}
              onClick={() => inspect(b)}
            >
              <span>
                <Glyph cat={b.id} size={15} />
                {b.title}
                <b>{t.progress(b.items)}%</b>
              </span>
              <span className="ra-track">
                <span
                  style={{
                    width: t.progress(b.items) + "%",
                    background: "var(--a)",
                  }}
                />
              </span>
              <small>
                {count(b.items)}/{b.items.length} · Theory{" "}
                {t.progress(b.items, theory)}% · Practice{" "}
                {t.progress(b.items, practice)}% · {skill(b.items).toFixed(1)}/5
              </small>
            </button>
          ))}
        </div>
        <div className="ra-panel">
          <h3>Cybersecurity skill radar</h3>
          <svg
            viewBox="0 0 500 400"
            role="img"
            aria-label="Average topic ratings and personal target by category"
          >
            {[1, 2, 3, 4, 5].map((i) => (
              <polygon
                key={i}
                points={polygon(() => i)}
                stroke="var(--muted)"
                opacity=".35"
                fill="none"
              />
            ))}
            {cats.map((c, i) => {
              const [x, y] = point(i, 1),
                [u, v] = point(i, 1.28);
              return (
                <g key={c.id}>
                  <line
                    x1={250}
                    y1={200}
                    x2={x}
                    y2={y}
                    stroke="var(--muted)"
                    opacity=".4"
                  />
                  <text
                    x={u}
                    y={v}
                    textAnchor="middle"
                    fontSize="15"
                    fill="currentColor"
                  >
                    {label(c.id)}
                  </text>
                </g>
              );
            })}
            {compare && (
              <polygon
                points={polygon(() => pref.target)}
                stroke="var(--muted)"
                strokeDasharray="5 4"
                strokeWidth={2}
                fill="none"
              />
            )}
            <polygon
              points={polygon((i) => skill(cats[i].items))}
              stroke="var(--green)"
              strokeWidth="2"
              fill="var(--green)"
              fillOpacity=".22"
            />
            {cats.map((c, i) => {
              const [x, y] = point(i, skill(c.items) / 5);
              return <circle key={i} cx={x} cy={y} r={4} fill="var(--green)" />;
            })}
          </svg>
          <div className="ra-row">
            <small className="success">● Current rating</small>
            <button onClick={() => show(!compare)} aria-pressed={compare}>
              Target outline
            </button>
            <label>
              Target level
              <select
                value={pref.target}
                onChange={(e) => update({ target: +e.target.value })}
              >
                {[1, 2, 3, 4, 5].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          <p>
            A completed topic can still be unrated. Set your proficiency in the
            topic editor after practicing.
          </p>
        </div>
      </div>
      <div className="ra-panel">
        <h3>Learning coverage heatmap</h3>
        <select
          aria-label="Heatmap branch"
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">All branches</option>
          {model.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <small>
          Dark grey · Not started　Grey · In progress　Green · Completed　Red ·
          Overdue
        </small>
        <div className="ra-heat">
          <div>
            <strong>Domain</strong>
            {metrics.map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
          {model.categories
            .filter((c) => !filter || filter === c.id)
            .map((c) => (
              <section key={c.id}>
                <h3 style={tone(c.id)}>{c.title}</h3>
                {c.children.map((b) => (
                  <button key={b.id} onClick={() => inspect(b)}>
                    <span>{b.title}</span>
                    {checks.map((test, i) => {
                      const v = t.progress(b.items, test),
                        over = b.items.some((r) =>
                          i === 3
                            ? late.has(r.id)
                            : r.due && r.due < day && !test(r),
                        ),
                        started =
                          i === 0 &&
                          b.items.some((r) => r.status === "In progress");
                      return (
                        <span
                          key={i}
                          title={
                            metrics[i] + " · " + (over ? "Overdue" : v + "%")
                          }
                          className={
                            over
                              ? "late"
                              : v === 100
                                ? "complete"
                                : v || started
                                  ? "partial"
                                  : ""
                          }
                        >
                          {b.items.length ? v + "%" : "—"}
                        </span>
                      );
                    })}
                  </button>
                ))}
              </section>
            ))}
        </div>
      </div>
    </Section>
  );
}
