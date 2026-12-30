"use client";
import { useState, useEffect, useEffectEvent } from "react";
import dynamic from "next/dynamic";
import {
  Bookmark,
  Trash2,
  Archive,
  Copy,
  X,
  Play,
  ChevronLeft,
  ChevronRight,
  Plus,
  Maximize2,
} from "lucide-react";
import {
  Row,
  Kind,
  make,
  checks,
  isNode,
  done,
  levels,
  dates,
  numeric,
  sum,
  duration,
  schema,
  checkTree,
} from "@/lib/model";
import {
  fields,
  nodeFields,
  opts,
  states,
  labels,
  long,
  choices,
  defaultStates,
  dueKinds,
} from "@/lib/fields";
import { Dialog, useStore, Bar, RecordActions } from "./store";
import { storeAttachment, downloadAttachment } from "@/lib/browser";
const Rich = dynamic(() => import("./rich"), { ssr: false });
const related: Record<string, Kind[]> = {
  Resources: ["Resource"],
  Notes: ["Note"],
  Practical: ["Lab"],
  Assessment: ["Question", "Attempt", "Interview"],
  Revision: ["Revision", "Flashcard", "Review"],
  Projects: ["Project", "Task"],
  Activity: ["Session", "Event"],
};
export default function Editor({
  item,
  initial,
}: {
  item: Row;
  initial: string;
}) {
  const {
    rows,
    all,
    p,
    save,
    open,
    t,
    start,
    create,
    remove,
    day,
    plan,
    browser,
    ask,
  } = useStore();
  const [r, edit] = useState(item),
    [tab, select] = useState(initial),
    [message, msg] = useState(""),
    [focus, wide] = useState(false);
  const [saved, marked] = useState(item),
    exists = rows.find((x) => x.id === r.id),
    node = isNode(r),
    profile = r.kind === "Profile",
    note = r.kind === "Note",
    k = r.kind,
    dirty = saved !== r;
  const children = t.children.get(r.id) || [],
    links = rows
      .filter((x) => x.link === r.id)
      .sort((a, b) => b.updated.localeCompare(a.updated));
  const index = t.ordered.findIndex((x) => x.id === r.id);
  function change(key: string, value: string) {
    edit({
      ...r,
      [key]: value,
      ...(key === "url" || key === "website"
        ? { verification: "Unverified" }
        : {}),
    });
    msg("");
  }
  async function commit(close = true) {
    const next = profile ? { ...r, onboarded: "1" } : r;
    const result = schema.safeParse(next);
    if (!result.success) {
      msg(result.error.issues[0].message);
      return false;
    }
    if (r.status === "Skipped" && k === "Task" && !r.reason) {
      msg("Add a skip reason");
      return false;
    }
    if (node) {
      try {
        checkTree([...all.filter((x) => x.id !== r.id), next]);
      } catch {
        msg("Choose a compatible parent outside this branch");
        return false;
      }
    }
    const batch = [next];
    if (k === "Plan" && !exists) batch.push({ ...p, activePlan: next.id });
    if (profile && plan && !p.onboarded) {
      const { schedule } = await import("@/lib/plan");
      const updated = { ...plan, start: r.start, end: r.end, hours: r.hours };
      try {
        batch.push(
          updated,
          ...rows
            .filter((x) => x.plan === plan.id)
            .map((x) => ({ ...x, deleted: day })),
          ...schedule(updated, rows).tasks,
        );
      } catch (e) {
        msg((e as Error).message);
        return false;
      }
    }
    if (await save(batch)) {
      marked(r);
      msg("Saved");
      if (close) open(null);
      return true;
    }
    msg("Could not save. Check your inputs and connection.");
    return false;
  }
  const autosave = useEffectEvent(() => void commit(false));
  useEffect(() => {
    if (note && dirty && r.title.trim()) {
      const id = setTimeout(() => autosave(), 1200);
      return () => clearTimeout(id);
    }
  }, [r, dirty, note]);
  async function leave(target: Row | null = null) {
    if (!p.onboarded) return;
    if (dirty && note && r.title.trim()) {
      void commit(false).then((ok) => {
        if (ok) open(target);
      });
      return;
    }
    if (
      !dirty ||
      (await ask({
        title: "Discard changes?",
        description: "Your unsaved edits will be lost.",
        cancel: "Keep editing",
        action: "Discard changes",
        danger: true,
      }))
    )
      open(target);
  }
  const keys = (node ? nodeFields : fields[k] || "notes").split(" ");
  if (!profile) {
    if (
      ![
        "Event",
        "Version",
        "Review",
        "Attempt",
        "Note",
        "Skill",
        "Question",
        "Flashcard",
      ].includes(k)
    )
      keys.unshift("status");
    if (node || dueKinds.includes(k)) keys.push("due");
    if (!node) keys.push("link");
    keys.push("tags");
  }
  function field(key: string) {
    let options = opts[key],
      list: Row[] | undefined;
    if (key === "status")
      options = [
        ...new Set(
          [
            ...(states[k] || defaultStates),
            ...(p.custom?.split(",") || []),
            r.status,
          ].filter(Boolean),
        ),
      ];
    if (key === "scope" && k === "Plan")
      options = ["Foundation", "All", "P1", "P2", "P3"];
    if (key === "type") options = choices[k] || [];
    if (key === "specialty" && k === "Plan")
      options = t.domains.map((d) => d.title);
    if (key === "parent")
      list = t.ordered.filter(
        (a) =>
          a !== r &&
          levels.indexOf(a.kind) <= levels.indexOf(k) &&
          a.id !== r.id &&
          !t.path.get(a.id)?.some((x) => x.id === r.id),
      );
    if (key === "prerequisite" && node)
      list = t.ordered.filter((x) => x.id !== r.id);
    if (key === "link")
      list = rows.filter(
        (x) =>
          x.id !== r.id &&
          !["Event", "Review", "Version", "Profile", "File"].includes(x.kind),
      );
    if (key === "dependency" || key === "plan")
      list = rows.filter(
        (x) => x.kind === (key === "plan" ? "Plan" : "Task") && x.id !== r.id,
      );
    const props = {
      value: r[key] || "",
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >,
      ) => change(key, e.target.value),
    };
    const label =
      k === "Session" && key === "minutes"
        ? "Active minutes"
        : k === "Certification" && key === "due"
          ? "Planned exam date"
          : k === "Job" && key === "due"
            ? "Application deadline"
            : labels[key] ||
              key
                .replace(/([A-Z])/g, " $1")
                .replace(/^./, (s) => s.toUpperCase());
    return (
      <label key={key} className={long.includes(key) ? "full" : ""}>
        {label}
        {list ? (
          <Linked
            {...{ list, label }}
            value={props.value}
            set={(s) => change(key, s)}
          />
        ) : options ? (
          <select {...props}>
            <option value="">Select…</option>
            {options.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : long.includes(key) ? (
          <textarea {...props} />
        ) : (
          <input
            {...props}
            type={
              dates.includes(key) || key === "deadline"
                ? "date"
                : key.startsWith("quiet")
                  ? "time"
                  : numeric.includes(key)
                    ? "number"
                    : "text"
            }
          />
        )}
      </label>
    );
  }
  const tabs = ["Overview", ...Object.keys(related), "Checkpoints", "Files"];
  const versions = links.filter((x) => x.kind === "Version");
  function linkedRecord(x: Row) {
    return (
      <div key={x.id} className="line linked-record">
        <button className="plain grow" onClick={() => leave(x)}>
          {x.title}
          <small>
            {x.action || x.score || x.recall || x.status} {x.due || x.date}
          </small>
        </button>
        <RecordActions row={x} onEdit={() => leave(x)} />
      </div>
    );
  }
  return (
    <Dialog wide close={() => leave()}>
      <div className="row">
        <small>
          {!p.onboarded
            ? "Set up your workspace"
            : (exists ? "Edit " : "New ") + k}{" "}
          {note && "· Autosave"}
        </small>
        <div className="actions">
          {exists && !profile && (
            <>
              <button
                className="plain"
                title="Bookmark"
                onClick={() => change("bookmark", r.bookmark ? "" : "1")}
              >
                <Bookmark fill={r.bookmark ? "currentColor" : "none"} />
              </button>
              <button
                className="plain"
                title="Focus mode"
                onClick={() => wide(!focus)}
              >
                <Maximize2 />
              </button>
              <button
                onClick={async () => {
                  if (!dirty || (await commit(false))) start(r);
                }}
              >
                <Play /> Timer
              </button>
            </>
          )}
          {p.onboarded && (
            <button
              className="plain"
              aria-label="Close"
              onClick={() => leave()}
            >
              <X />
            </button>
          )}
        </div>
      </div>
      {node && !focus && (
        <div className="actions">
          {t.path.get(r.id)?.map((a) => (
            <button key={a.id} className="plain" onClick={() => leave(a)}>
              {a.title} ›
            </button>
          ))}
        </div>
      )}
      <label>
        {profile
          ? "Your name"
          : k === "Job"
            ? "Job title"
            : k === "Flashcard"
              ? "Question"
              : "Title"}
        <input
          autoFocus={!exists}
          style={{ fontSize: 20, fontWeight: 550 }}
          value={r.title}
          onChange={(e) => change("title", e.target.value)}
        />
      </label>
      {exists && node && (
        <>
          <div className="row">
            <small>
              {t.progress(t.leaves.get(r.id))}% complete ·{" "}
              {t.leaves.get(r.id)?.length} learning items ·{" "}
              {duration(sum(links.filter((x) => x.kind === "Session")))} studied
            </small>
            <div className="actions">
              <button
                disabled={index <= 0}
                onClick={() => leave(t.ordered[index - 1])}
              >
                <ChevronLeft />
                Previous
              </button>
              <button
                disabled={index >= t.ordered.length - 1}
                onClick={() => leave(t.ordered[index + 1])}
              >
                Next
                <ChevronRight />
              </button>
            </div>
          </div>
          <Bar value={t.progress(t.leaves.get(r.id))} />
          <div className="tabs">
            {tabs.map((x) => (
              <button
                key={x}
                className={tab === x ? "selected" : ""}
                onClick={() => select(x)}
              >
                {x}
              </button>
            ))}
          </div>
        </>
      )}
      {node && tab === "Overview" && exists && (
        <small>
          Last studied {links.find((x) => x.kind === "Session")?.date || "—"} ·
          Last reviewed {links.find((x) => x.kind === "Revision")?.last || "—"}{" "}
          · Next review {links.find((x) => x.kind === "Revision")?.due || "—"}
        </small>
      )}
      {tab === "Checkpoints" ? (
        checks.map((c, i) => (
          <div key={c} className="row">
            <label className="flexrow" style={{ flexDirection: "row" }}>
              <input
                type="checkbox"
                disabled={!!r["na" + i]}
                checked={!!r["check" + i]}
                onChange={(e) =>
                  change("check" + i, e.target.checked ? "1" : "")
                }
              />
              {c}
            </label>
            <button onClick={() => change("na" + i, r["na" + i] ? "" : "1")}>
              {r["na" + i] ? "Not applicable" : "Required"}
            </button>
          </div>
        ))
      ) : related[tab] ? (
        <>
          <div className="actions">
            {related[tab]
              .filter((x) => !["Attempt", "Review", "Event"].includes(x))
              .map((x) => (
                <button key={x} onClick={() => create(x, { link: r.id })}>
                  <Plus />
                  {x}
                </button>
              ))}
          </div>
          {links.filter((x) => related[tab].includes(x.kind)).map(linkedRecord)}
        </>
      ) : (
        tab !== "Files" && (
          <>
            {note && (
              <Rich body={r.body || ""} change={(v) => change("body", v)} />
            )}
            {!focus && <div className="fields">{keys.map(field)}</div>}
            {exists && node && (
              <>
                <div className="row">
                  <h3>Inside this {k.toLowerCase()}</h3>
                  <button
                    onClick={() =>
                      create(
                        k === "Category"
                          ? "Domain"
                          : k === "Domain"
                            ? "Topic"
                            : "Subtopic",
                        { parent: r.id },
                      )
                    }
                  >
                    <Plus /> Add child
                  </button>
                </div>
                <div>{children.map(linkedRecord)}</div>
              </>
            )}
            {exists && !node && !profile && (
              <div>
                {links
                  .filter((x) => !["Event", "File", "Version"].includes(x.kind))
                  .map(linkedRecord)}
              </div>
            )}
            {note && versions.length > 0 && (
              <details>
                <summary>Version history ({versions.length})</summary>
                {versions.map((x) => (
                  <button
                    key={x.id}
                    className="line"
                    onClick={async () => {
                      if (
                        await ask({
                          title: "Restore note version?",
                          description:
                            "Replace the note body with the version from " +
                            new Date(x.created).toLocaleString() +
                            ".",
                          action: "Restore version",
                        })
                      )
                        void save([{ ...r, body: x.body }]).then((ok) => {
                          if (ok) open(null);
                        });
                    }}
                  >
                    {new Date(x.created).toLocaleString()} ·{" "}
                    {x.body.slice(0, 45)}
                  </button>
                ))}
              </details>
            )}
          </>
        )
      )}
      {exists && !profile && (!node || tab === "Files") && (
        <>
          <label>
            Attach evidence · 3 MB maximum
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.txt,.pdf"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (browser) {
                  try {
                    const path = await storeAttachment(f);
                    await save([make("File", f.name, { path, link: r.id })]);
                  } catch (error) {
                    msg((error as Error).message);
                  }
                  return;
                }
                const res = await fetch("/api/files", {
                  method: "POST",
                  body: f,
                });
                const data = await res.json();
                if (res.ok)
                  await save([
                    make("File", f.name, { path: data.path, link: r.id }),
                  ]);
                else msg(data.error);
              }}
            />
          </label>
          {links
            .filter((x) => x.kind === "File")
            .map((x) => (
              <div key={x.id} className="line linked-record">
                {browser ? (
                  <button
                    className="grow"
                    onClick={() =>
                      downloadAttachment(x.path).catch((e) => msg(e.message))
                    }
                  >
                    {x.title} ↗
                  </button>
                ) : (
                  <a className="button grow" href={"/api/files?path=" + x.path}>
                    {x.title} ↗
                  </a>
                )}
                <RecordActions row={x} onEdit={() => leave(x)} />
              </div>
            ))}
        </>
      )}
      {message && <p role="status">{message}</p>}
      <div
        className="row"
        style={{
          position: "sticky",
          bottom: 0,
          background: "var(--card)",
          paddingBlock: 10,
          zIndex: 2,
        }}
      >
        <div className="actions">
          {exists && !profile && (
            <>
              <button
                title="Delete"
                className="danger"
                onClick={() => remove([r])}
              >
                <Trash2 /> Delete
              </button>
              <button title="Archive" onClick={() => remove([r], "archived")}>
                <Archive />
              </button>
              <button
                title="Duplicate"
                onClick={() =>
                  open({
                    ...r,
                    id: crypto.randomUUID(),
                    title: r.title + " copy",
                    created: new Date().toISOString(),
                    order: String(Date.now()),
                  })
                }
              >
                <Copy />
              </button>
              {k === "Plan" && (
                <button
                  onClick={() => {
                    const copy = {
                      ...r,
                      id: crypto.randomUUID(),
                      title: r.title + " copy",
                      created: new Date().toISOString(),
                    };
                    void save([
                      copy,
                      ...rows
                        .filter((a) => a.plan === r.id)
                        .map((a) => ({
                          ...a,
                          plan: copy.id,
                          id: crypto.randomUUID(),
                          status: "Planned",
                          completed: "",
                        })),
                    ]).then((ok) => {
                      if (ok) open(null);
                    });
                  }}
                >
                  Copy with tasks
                </button>
              )}
              {node && (
                <button
                  onClick={() =>
                    create("Flashcard", {
                      title: r.title,
                      link: r.id,
                      answer: r.description || "",
                    })
                  }
                >
                  Flashcard
                </button>
              )}
              {note && (
                <button
                  onClick={() =>
                    create("Flashcard", {
                      title: r.title,
                      link: r.id,
                      answer: window.getSelection()?.toString() || r.body || "",
                    })
                  }
                >
                  Flashcard
                </button>
              )}
            </>
          )}
        </div>
        <div className="actions">
          {node && !children.length && (
            <button
              onClick={() =>
                edit({ ...r, status: done(r) ? "Not started" : "Completed" })
              }
            >
              {done(r) ? "Reopen" : "Mark complete"}
            </button>
          )}
          <button className="primary" onClick={() => commit()}>
            {!p.onboarded ? "Create workspace" : "Save changes"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
function Linked({
  list,
  value,
  set,
  label,
}: {
  list: Row[];
  value: string;
  set: (s: string) => void;
  label: string;
}) {
  const [q, input] = useState(""),
    [show, toggle] = useState(false);
  return (
    <div>
      <button
        style={{ width: "100%", justifyContent: "start" }}
        onClick={() => toggle(!show)}
      >
        {list.find((x) => x.id === value)?.title || "Select…"}
      </button>
      {show && (
        <div style={{ maxHeight: 200, overflow: "auto" }}>
          <input
            type="search"
            placeholder={"Search " + label}
            value={q}
            onChange={(e) => input(e.target.value)}
          />
          <button
            onClick={() => {
              set("");
              toggle(false);
            }}
          >
            None
          </button>
          {list
            .filter((x) => x.title.toLowerCase().includes(q.toLowerCase()))
            .slice(0, 60)
            .map((x) => (
              <button
                className="line"
                key={x.id}
                onClick={() => {
                  set(x.id);
                  toggle(false);
                }}
              >
                {x.title}
                <small>{x.kind}</small>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
