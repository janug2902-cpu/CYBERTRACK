"use client";
import { useState } from "react";
import Papa from "papaparse";
import {
  Row,
  Kind,
  isNode,
  make,
  schema,
  checkTree,
  active,
} from "@/lib/model";
import { useStore, Empty } from "./store";
import { recoveryGroups, restoreChanges } from "@/lib/trash";
function download(name: string, text: string) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([text], { type: "application/octet-stream" }),
    );
  a.download = "CyberTrack-" + name;
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export default function Tools() {
  const {
    ask,
    p,
    local,
    browser,
    page,
    open,
    all,
    rows,
    go,
    patch,
    save,
    notify,
    modal,
  } = useStore();
  const [pending, set] = useState<Row[]>([]),
    [err, error] = useState(""),
    [kind, type] = useState<Kind>("Subtopic"),
    [mode, select] = useState("Keep existing");
  if (page === 21)
    return (
      <div className="stack">
        <h1>Settings</h1>
        <section className="panel stack">
          <h2>{p.title}</h2>
          <p>
            {browser
              ? "Saved in this browser only"
              : local
                ? "Saved on this computer"
                : "Cloud workspace for this browser"}
          </p>
          <div className="actions">
            <button className="primary" onClick={() => open(p)}>
              Edit profile & preferences
            </button>
            <button onClick={() => go(22)}>Manage data</button>
            <button onClick={() => modal("Notifications")}>
              Install app & notifications
            </button>
            <button onClick={() => patch(p, { layout: "", hidden: "" })}>
              Restore dashboard layout
            </button>
          </div>
        </section>
        <section className="panel stack">
          <h2>Appearance</h2>
          <div className="actions">
            {["Dark", "Light", "System"].map((x) => (
              <button
                className={p.theme === x ? "selected" : ""}
                key={x}
                onClick={() => patch(p, { theme: x })}
              >
                {x}
              </button>
            ))}
          </div>
        </section>
        {!local && (
          <p>
            Export a backup before clearing site data or switching browsers. A
            new browser opens a separate workspace.
          </p>
        )}
      </div>
    );
  if (page === 23)
    return (
      <div className="stack">
        <h1>Help</h1>
        {Object.entries({
          "Getting started":
            "Follow the foundation month in Study Planner. Open Today’s Tasks to begin, or use Ctrl / Cmd + K to find an item. Internet access is required for cloud edits.",
          "What counts as progress?":
            "Only terminal topics count. Completion does not raise proficiency. Use Checkpoints to record theory and practice separately. Parent status changes leave children untouched. Customize weighting and exclusions in Settings.",
          "How should I plan?":
            "Edit a plan and preview its schedule. Review any shortfall before applying. Drag tasks on the calendar to change dates. Record study time with the timer or add a manual session in Study Activity.",
          "How do reviews work?":
            "Completed topics schedule a review. Again resets to tomorrow, Hard steps back with a shorter interval, Good advances one step and Easy advances two. Use Space to reveal flashcards and keys 1–4 to rate. Quiz results are personal practice only.",
          "Where is my data?": browser
            ? "Your records and attachments are stored in this browser. Export your records in Data Management and download attachments separately before clearing site data or switching devices."
            : local
              ? "Your personal workspace is saved on this computer. Export a JSON backup before switching environments."
              : "Your cloud workspace is linked to this browser. Export a backup before clearing cookies. Use Data Management to export records. Files must be backed up separately.",
          "Safe study":
            "Use only authorized learning environments. Avoid storing credentials, private keys and customer data in notes or reports. This tracker does not execute security tools.",
        }).map(([k, v]) => (
          <section className="panel stack" key={k}>
            <h2>{k}</h2>
            <p>{v}</p>
          </section>
        ))}
      </div>
    );
  function csv(k: string) {
    const list =
      k === "Tree" || k === "Progress"
        ? rows.filter(isNode)
        : rows.filter((x) => x.kind === k);
    if (!list.length) {
      notify("No records to export");
      return;
    }
    download(
      k + ".csv",
      Papa.unparse(list, {
        columns: [...new Set(list.flatMap((x) => Object.keys(x)))],
        escapeFormulae: true,
      }),
    );
  }
  async function preview(file: File) {
    set([]);
    error("");
    try {
      if (file.size > 4000000) throw Error("Maximum import size is 4 MB");
      const text = await file.text();
      let data: unknown;
      if (file.name.endsWith(".csv")) {
        const result = Papa.parse<Record<string, string>>(text, {
          header: true,
          skipEmptyLines: true,
        });
        if (result.errors.length) throw Error(result.errors[0].message);
        data = result.data;
      } else if (file.name.endsWith(".md"))
        data = [{ kind: "Note", title: file.name, body: text }];
      else {
        const parsed = JSON.parse(text);
        data = parsed.rows || parsed;
      }
      if (!Array.isArray(data) || !data.length)
        throw Error("Expected a list of records");
      const list = data.map((r, i) => {
        const parsed = schema.safeParse({
          ...make(r.kind || kind, r.title || ""),
          ...r,
        });
        if (!parsed.success)
          throw Error(
            "Row " + (i + 1) + " · " + parsed.error.issues[0].message,
          );
        return parsed.data;
      });
      if (new Set(list.map((r) => r.id)).size !== list.length)
        throw Error("Duplicate IDs inside import");
      set(list);
    } catch (e) {
      error((e as Error).message);
    }
  }
  const conflict = (r: Row) =>
    all.find(
      (x) =>
        x.id === r.id ||
        (x.title === r.title && x.kind === r.kind && x.parent === r.parent),
    );
  async function apply() {
    const replace = mode === "Replace workspace",
      changes = replace
        ? pending
        : pending
            .filter((r) => mode !== "Keep existing" || !conflict(r))
            .map((x) => ({ ...x, id: conflict(x)?.id || x.id }));
    const map = new Map((replace ? [] : all).map((r) => [r.id, r]));
    changes.forEach((r) => map.set(r.id, r));
    const next = Array.from(map.values());
    try {
      checkTree(next);
      if (next.filter((x) => x.kind === "Profile" && active(x)).length !== 1)
        throw Error("A backup must contain one active profile");
      if (
        (await ask({
          title: replace ? "Replace workspace?" : "Import records?",
          description:
            mode +
            " · " +
            changes.length +
            " changes. Export a backup first to keep a copy of your current records.",
          action: replace ? "Replace workspace" : "Import records",
          danger: mode !== "Keep existing",
        })) &&
        (await save(changes, replace))
      ) {
        set([]);
        notify("Import complete");
      }
    } catch (e) {
      error((e as Error).message);
    }
  }
  return (
    <div className="stack">
      <h1>Data management</h1>
      <section className="panel stack">
        <h2>Export workspace</h2>
        <p>
          JSON includes records and private attachment references. Back up file
          contents separately.
        </p>
        <div className="actions">
          <button
            className="primary"
            onClick={() =>
              download(
                "workspace.json",
                JSON.stringify({ version: 1, rows: all }),
              )
            }
          >
            Workspace JSON
          </button>
          {[
            "Tree",
            "Progress",
            "Session",
            "Lab",
            "Project",
            "Review",
            "Resource",
            "Flashcard",
          ].map((k) => (
            <button key={k} onClick={() => csv(k)}>
              {k} CSV
            </button>
          ))}
          <button
            onClick={() =>
              download(
                "notes.md",
                rows
                  .filter((x) => x.kind === "Note")
                  .map((r) => "# " + r.title + "\n\n" + (r.body || ""))
                  .join("\n\n---\n\n"),
              )
            }
          >
            Notes Markdown
          </button>
        </div>
      </section>
      <section className="panel stack">
        <h2>Import and restore</h2>
        <p>
          Upload JSON, Markdown or a CSV with a title column. Choose a default
          type for rows without a kind.
        </p>
        <div className="actions">
          <select value={kind} onChange={(e) => type(e.target.value as Kind)}>
            {["Subtopic", "Topic", "Resource", "Flashcard", "Note"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <input
            type="file"
            accept=".json,.csv,.md"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void preview(f);
            }}
          />
        </div>
        {err && <p className="danger">{err}</p>}
        {!!pending.length && (
          <>
            <p>
              {pending.length} records · {pending.filter(conflict).length}{" "}
              conflicts
            </p>
            {pending.slice(0, 8).map((r) => (
              <small key={r.id}>
                {r.kind} · {r.title}
              </small>
            ))}
            <select value={mode} onChange={(e) => select(e.target.value)}>
              {["Keep existing", "Overwrite matches", "Replace workspace"].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
            <button onClick={apply}>Confirm import</button>
          </>
        )}
      </section>
      <section className="panel stack">
        <h2>Archive & trash</h2>
        {all.every(active) && <Empty>Nothing to restore.</Empty>}
        {recoveryGroups(all).map((items) => {
          const ids = new Set(items.map((x) => x.id));
          const r =
            items.find((x) => !ids.has(x.parent) && !ids.has(x.plan)) ||
            items[0];
          return (
            <div className="line" key={r.id}>
              <div className="grow">
                {r.title}
                <small>
                  {r.kind} · {r.archived ? "Archived" : "Deleted"}{" "}
                  {r.archived || r.deleted}{" "}
                  {items.length > 1 && " · " + items.length + " items"}
                </small>
              </div>
              <button
                aria-label={"Restore " + r.title}
                onClick={async () => {
                  try {
                    if (await save(restoreChanges(all, items)))
                      notify("Restored " + r.title);
                  } catch (e) {
                    notify((e as Error).message);
                  }
                }}
              >
                Restore
              </button>
            </div>
          );
        })}
      </section>
      <button
        className="danger"
        onClick={async () => {
          if (
            await ask({
              kind: "reset",
              title: "Reset curriculum progress?",
              description:
                "This clears topic completion, proficiency and checkpoints across the curriculum.",
              action: "Reset progress",
            })
          )
            void save(
              rows.filter(isNode).map((r) => ({
                ...r,
                status: "Not started",
                level: "0",
                completed: "",
                ...Object.fromEntries(
                  Array.from({ length: 9 }, (_, i) => ["check" + i, ""]),
                ),
              })),
            );
        }}
      >
        Reset curriculum progress
      </button>
    </div>
  );
}
