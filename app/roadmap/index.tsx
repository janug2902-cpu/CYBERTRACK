"use client";
import { useMemo, useState } from "react";
import {
  Compass,
  Network,
  Route,
  Workflow,
  GitBranch,
  SlidersHorizontal,
  ArrowDownRight,
} from "lucide-react";
import { useStore } from "../store";
import {
  buildModel,
  defaults,
  preferences,
  additions,
  count,
  type Branch,
  type Settings,
} from "./model";
import {
  Context,
  Detail,
  Personalize,
  jump,
  sections,
  Section,
  hue,
} from "./shared";
import { Knowledge, Directory } from "./knowledge";
import { TShape, Graph, Relationships } from "./visuals";
import { Timelines } from "./timelines";
import { Careers, Library } from "./directory";
import { Progress } from "./progress";
import "./roadmap.css";

const modes = [
  "Knowledge Tree",
  "Knowledge Graph",
  "Mind Map",
  "Learning Timeline",
  "T-Shaped Model",
];
const modeIcons = [GitBranch, Network, Workflow, Route, Compass];
export default function AtlasTab() {
  const { p, t, save, patch, all, ask, notify } = useStore();
  const pref = useMemo(() => preferences(p), [p]),
    model = useMemo(() => buildModel(t, all, pref), [t, all, pref]);
  const [mode, choose] = useState(0),
    [detail, show] = useState<string>(),
    [customize, edit] = useState(false);
  const tone = (id: string) => hue(id, pref);
  function inspect(b?: Branch) {
    show(b?.id);
  }
  async function update(options: Partial<Settings>) {
    return patch(p, { roadmap: JSON.stringify({ ...pref, ...options }) });
  }
  async function install(branches: Branch[]) {
    const list = additions(model, t, branches),
      n = list.filter((r) => r.kind === "Subtopic").length;
    if (!n) {
      notify(
        "No matching active curriculum domain. Link an existing topic instead.",
      );
      return;
    }
    if (
      (await ask({
        title:
          n === 1
            ? "Add “" + list.at(-1)!.title + "”?"
            : "Add " + n + " topics?",
        description:
          "Add to Roadmap extensions in the existing curriculum. Your learning total will increase. Completed records will stay unchanged.",
        action: "Add to curriculum",
      })) &&
      (await save(list))
    ) {
      show(undefined);
      edit(false);
      notify("Added " + n + " learning " + (n === 1 ? "topic" : "topics"));
    }
  }
  const deep = model.by((pref.custom ? pref : defaults).specialties);
  const b = detail ? model.lookup.get(detail) : undefined;
  return (
    <Context.Provider value={{ model, pref, inspect, install, update, tone }}>
      <div className="ra">
        <div className="ra-nav">
          <select
            value=""
            aria-label="Jump to roadmap section"
            onChange={(e) => jump(+e.target.value)}
          >
            <option value="" disabled>
              Jump to section
            </option>
            {sections.map((s, i) => (
              <option key={s} value={i + 1}>
                {String(i + 1).padStart(2, "0")} · {s}
              </option>
            ))}
          </select>
          {[2, 4, 7, 9, 12].map((n, i) => (
            <button key={n} className="plain" onClick={() => jump(n)}>
              {["Tree", "T-Shape", "30 Days", "Careers", "Progress"][i]}
            </button>
          ))}
          <button onClick={() => edit(true)}>
            <SlidersHorizontal /> Customize
          </button>
        </div>
        <section id="atlas-1" className="ra-intro">
          <div>
            <small>01　 /　 Roadmap Overview</small>
            <h2>ChatGPT Roadmap</h2>
            <p>
              {model.categories.length} branches ·{" "}
              {model.domains.filter((d) => !d.id.startsWith("extra")).length}{" "}
              curated domains · {t.all.length} tracked topics
            </p>
            <div className="ra-numbers">
              {[
                [t.progress() + "%", "Overall coverage"],
                [count(t.all) + " / " + t.all.length, "Completed topics"],
                [t.progress(deep) + "%", "Specialization"],
              ].map(([v, title]) => (
                <div key={title}>
                  <strong>{v}</strong>
                  <small>{title}</small>
                </div>
              ))}
            </div>
          </div>
          <svg viewBox="0 0 320 180" aria-hidden="true">
            {[36, 56, 79, 101].map((r) => (
              <circle
                key={r}
                cx="160"
                cy="90"
                r={r}
                stroke="var(--line)"
                fill="none"
                strokeDasharray={r === 101 ? "2 4" : undefined}
              />
            ))}
            {model.categories.slice(0, 9).map((c, i) => {
              const a = (i * 2 * Math.PI) / 9,
                rad = i % 2 ? 79 : 56,
                x = 160 + rad * Math.cos(a),
                y = 90 + rad * Math.sin(a);
              return (
                <g key={c.id} style={tone(c.id)}>
                  <path
                    d={
                      "M160 90 L" +
                      x +
                      " " +
                      y +
                      " H" +
                      (x < 160 ? x - 40 : x + 40)
                    }
                    fill="none"
                    stroke="var(--a)"
                    opacity=".65"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="5"
                    fill="var(--d)"
                    stroke="var(--a)"
                    strokeWidth="2"
                  />
                  <circle
                    cx={x < 160 ? x - 40 : x + 40}
                    cy={y}
                    r="2"
                    fill="var(--a)"
                  />
                </g>
              );
            })}
            <circle cx="160" cy="90" r="19" fill="#304960" stroke="#789CC0" />
            <path
              d="M160 78l10 5v7q0 8-10 12-10-4-10-12v-7z M155 90l4 4 7-8"
              fill="none"
              stroke="white"
              strokeWidth="2"
            />
          </svg>
        </section>
        <div className="ra-modes">
          {modes.map((m, i) => {
            const I = modeIcons[i];
            return (
              <button
                key={m}
                aria-pressed={mode === i}
                onClick={() => {
                  if (i >= 3) {
                    jump(i === 3 ? 6 : 4);
                  } else choose(i);
                }}
              >
                <I />
                {m}
                {i >= 3 && <ArrowDownRight size={13} />}
              </button>
            );
          })}
        </div>
        <Section
          n={2}
          caption="Explore concepts and defensive outcomes. Restrict all practical security testing to explicitly authorized labs."
        >
          <Knowledge
            visual={(nodes, q) =>
              mode ? (
                <Graph key={mode + q} nodes={nodes} q={q} mind={mode === 2} />
              ) : null
            }
          />
        </Section>
        <Section n={3}>
          <Directory />
        </Section>
        <Section n={4}>
          <TShape />
        </Section>
        <Section n={5}>
          <Relationships />
        </Section>
        <Timelines />
        <Careers />
        <Library tool />
        <Library />
        <Progress />
        {b && <Detail key={b.id} b={b} />}
        {customize && <Personalize close={() => edit(false)} />}
      </div>
    </Context.Provider>
  );
}
