"use client";
import { useEffect, useMemo, useState, useRef } from "react";
import {
  PanelLeft,
  ChevronRight,
  Search,
  Plus,
  Bell,
  ChevronsUpDown,
  ShieldCheck,
  Menu,
  Sun,
  Moon,
  Timer,
  X,
  ArrowUpRight,
} from "lucide-react";
import dynamic from "next/dynamic";
import {
  active,
  done,
  tree,
  today,
  make,
  shift,
  schema,
  isNode,
  matches,
  elapsed,
  Row,
  Snapshot,
  Kind,
} from "@/lib/model";
import {
  Context,
  RecordActions,
  Store,
  useStore,
  nav,
  icons,
  pages,
  modules,
  Dialog,
  Mark,
  Empty,
} from "./store";
import Overview from "./overview";
import { useActionDialog } from "./action-dialog";
import { NotificationCenter, useDevice, useReminders } from "./notifications";
import { openBrowserWorkspace, saveBrowserWorkspace } from "@/lib/browser";
import { removalFor, removalChanges, type Removal } from "@/lib/trash";
const Tree = dynamic(() => import("./tree"));
const Editor = dynamic(() => import("./editor"));
const Modules = dynamic(() => import("./modules"));
const Insights = dynamic(() => import("./insights"));
const Tools = dynamic(() => import("./tools"));
const Clock = dynamic(() => import("./timer"));
const endpoint = "/api/workspace";
function Main() {
  const { ask, actionDialog } = useActionDialog();
  const [removal, askRemoval] = useState<Removal | null>(null);
  const [removalError, setRemovalError] = useState("");
  const [snap, set] = useState<Snapshot | null>(null),
    ref = useRef<Snapshot | null>(null),
    [error, fail] = useState("");
  const [page, goTo] = useState(0),
    [popup, show] = useState(""),
    [detail, edit] = useState<Row | null>(null),
    [tab, section] = useState("Overview"),
    [toast, notify] = useState(""),
    [mobile, drawer] = useState(false),
    [busy, spin] = useState(false),
    [offline, network] = useState(false);
  const pending = useRef(false);
  const reading = useRef(false);
  useEffect(() => {
    async function load() {
      if (
        reading.current ||
        pending.current ||
        (document.hidden && ref.current)
      )
        return;
      reading.current = true;
      const old = ref.current;
      try {
        let data: Snapshot;
        if (old?.browser) {
          data = await openBrowserWorkspace();
        } else {
          const res = await fetch(
            endpoint +
              "?revision=" +
              (old?.revision || 0) +
              "&zone=" +
              encodeURIComponent(
                Intl.DateTimeFormat().resolvedOptions().timeZone,
              ),
            old
              ? { cache: "no-store" }
              : {
                  method: "POST",
                  cache: "no-store",
                  headers: {
                    "Content-Type": "application/json",
                    "X-Open-Workspace": "1",
                  },
                },
          ).catch(async (error) => {
            if (old || localStorage.getItem("ct-browser-workspace") !== "1")
              throw error;
            return Response.json(await openBrowserWorkspace());
          });
          if (res.status === 204) return;
          const response = await res.json();
          if (!res.ok) throw Error(response.error);
          data = response.browser
            ? await openBrowserWorkspace(response)
            : response;
          if (!old) {
            try {
              if (response.browser)
                localStorage.setItem("ct-browser-workspace", "1");
              else localStorage.removeItem("ct-browser-workspace");
            } catch {
              /* Site storage can be restricted. */
            }
          }
        }
        if (
          !pending.current &&
          ref.current === old &&
          (!old || old.revision !== data.revision)
        ) {
          if (old && document.querySelector("dialog[open]")) {
            notify("Changes on another device. Refresh before editing.");
            return;
          }
          ref.current = data;
          set(data);
        }
        fail("");
        network(!navigator.onLine);
      } catch (e) {
        if (!ref.current) fail((e as Error).message);
        else notify((e as Error).message);
        network(!navigator.onLine);
      } finally {
        reading.current = false;
      }
    }
    function off() {
      network(true);
    }
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show("Search");
      }
    }
    void load();
    const interval = setInterval(load, 60000);
    window.addEventListener("focus", load);
    window.addEventListener("online", load);
    window.addEventListener("offline", off);
    window.addEventListener("keydown", key);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", load);
      window.removeEventListener("online", load);
      window.removeEventListener("offline", off);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => notify(""), 4500);
      return () => clearTimeout(id);
    }
  }, [toast]);
  const all = useMemo(() => snap?.rows || [], [snap]),
    rows = useMemo(() => all.filter(active), [all]),
    p = rows.find((r) => r.kind === "Profile")!;
  const t = useMemo(() => tree(all, p), [all, p]);
  const device = useDevice(show);
  const list = useReminders(device, rows, p);
  const { alerts, quiet } = list;
  useEffect(() => {
    if (
      !snap?.browser ||
      !device.sw ||
      !navigator.onLine ||
      process.env.NODE_ENV !== "production"
    )
      return;
    // Load lazy page chunks once the worker can cache them for offline launches.
    const id = setTimeout(() => {
      void Promise.allSettled([
        import("./tree"),
        import("./roadmap"),
        import("./editor"),
        import("./modules"),
        import("./insights"),
        import("./tools"),
        import("./timer"),
        import("./practice"),
        import("./rich"),
      ]);
    }, 1800);
    return () => clearTimeout(id);
  }, [snap?.browser, device.sw]);
  if (!snap)
    return (
      <div className="center">
        <div className="stack workspace-loading">
          <h2>
            <ShieldCheck /> CyberTrack
          </h2>
          {error ? (
            <>
              <p>{error}</p>
              <button onClick={() => location.reload()}>Retry</button>
            </>
          ) : (
            <div className="skeleton" aria-label="Opening workspace" />
          )}
        </div>
      </div>
    );
  const day = today(p.zone),
    timer = rows.find((x) => x.kind === "Session" && x.status === "Active"),
    plan = rows.find((r) => r.id === p.activePlan);
  async function save(input: Row[], replace = false) {
    if (!input.length) return true;
    if (pending.current || (!snap?.browser && !navigator.onLine)) {
      notify(
        pending.current
          ? "Saving in progress. Please retry."
          : "Connect to the internet to save.",
      );
      return false;
    }
    const old = ref.current!,
      map = new Map((replace ? [] : old.rows).map((x) => [x.id, x])),
      changed = new Map<string, Row>();
    try {
      const batch = new Map(input.map((x) => [x.id, x]));
      if (!replace)
        for (const changed of input) {
          if (
            !isNode(changed) ||
            !done(changed) ||
            done(map.get(changed.id) || changed)
          )
            continue;
          for (const task of old.rows.filter(
            (x) =>
              x.kind === "Task" &&
              active(x) &&
              x.link === changed.id &&
              x.type !== "Practice" &&
              !done(x),
          ))
            batch.set(task.id, { ...task, status: "Completed" });
        }
      for (const item of batch.values()) {
        const before = map.get(item.id);
        const r = schema.parse({
          ...item,
          updated: new Date().toISOString(),
          completed: done(item) ? item.completed || day : "",
        });
        if (before && before.kind !== r.kind)
          throw Error("Record type cannot change");
        map.set(r.id, r);
        changed.set(r.id, r);
        if (replace || ["Event", "Version", "Profile"].includes(r.kind))
          continue;
        const log = make("Event", r.title, {
          date: day,
          link: r.id,
          action: r.deleted
            ? "Deleted"
            : r.archived
              ? "Archived"
              : !before
                ? "Created"
                : before.status !== r.status
                  ? r.status
                  : "Updated",
          type: r.kind,
        });
        changed.set(log.id, log);
        map.set(log.id, log);
        if (r.kind === "Note" && before?.body && r.body !== before.body) {
          const version = make("Version", r.title, {
            body: before.body,
            link: r.id,
            date: day,
          });
          map.set(version.id, version);
          changed.set(version.id, version);
        }
        if (
          isNode(r) &&
          done(r) &&
          (!before || !done(before)) &&
          p.auto !== "Off" &&
          !Array.from(map.values()).some(
            (x) => x.kind === "Revision" && x.link === r.id && active(x),
          )
        ) {
          const rev = make("Revision", r.title, {
            link: r.id,
            due: shift(day, +p.intervals.split(",")[0]),
            status: "Scheduled",
            minutes: "10",
          });
          map.set(rev.id, rev);
          changed.set(rev.id, rev);
        }
      }
      pending.current = true;
      spin(true);
      set({ ...old, rows: [...map.values()] });
      if (old.browser) {
        ref.current = await saveBrowserWorkspace({
          ...old,
          revision: old.revision + 1,
          rows: [...map.values()],
        });
      } else {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            changes: [...changed.values()],
            revision: old.revision,
            replace,
          }),
        });
        const out = await res.json();
        if (!res.ok) throw Error(out.error);
        ref.current = {
          ...old,
          revision: out.revision,
          rows: [...map.values()],
        };
      }
      set(ref.current);
      return true;
    } catch (e) {
      set(old);
      notify(
        (e as { issues?: { message: string }[] }).issues?.[0].message ||
          (e as Error).message,
      );
      return false;
    } finally {
      pending.current = false;
      spin(false);
    }
  }
  const patch = (r: Row, props: Record<string, string>) =>
    save([{ ...r, ...props }]);
  function open(r: Row | null, s = "Overview") {
    show("");
    section(s);
    edit(r);
  }
  function go(i: number) {
    goTo(i);
    drawer(false);
    open(null);
    window.scrollTo(0, 0);
  }
  function create(k: Kind, props: Record<string, string> = {}) {
    open(
      make(k, "", {
        priority: p.priority || "P1",
        ...(k === "Session"
          ? { date: day, status: "Completed" }
          : k === "Task"
            ? { due: day, plan: plan?.id || "", minutes: "30" }
            : k === "Plan"
              ? {
                  start: day,
                  end: shift(day, 29),
                  scope: "Foundation",
                  hours: p.hours,
                }
              : k === "Revision" || k === "Flashcard"
                ? { due: day }
                : k === "Goal"
                  ? { start: day, target: "1", metric: "Subtopic" }
                  : k === "Job"
                    ? { status: "Saved" }
                    : k === "Skill"
                      ? { target: "4", level: "0" }
                      : k === "Question"
                        ? { type: "Single choice" }
                        : {}),
        ...props,
      }),
    );
  }
  function remove(rs: Row[], key: Removal["key"] = "deleted") {
    const next = removalFor(all, rs, key);
    if (!next.affected.length) return;
    setRemovalError("");
    askRemoval(next);
  }
  async function confirmRemoval() {
    if (!removal || busy) return;
    // Note autosave may have committed while the confirmation was open.
    const latest = removalFor(all, removal.roots, removal.key);
    if (!latest.affected.length) return;
    const ok = await save(removalChanges(latest, day));
    if (!ok) {
      setRemovalError(
        "Could not save this change. Check your connection and retry.",
      );
      return;
    }
    if (detail && latest.affected.some((x) => x.id === detail.id)) open(null);
    askRemoval(null);
    notify(
      (latest.key === "deleted" ? "Moved to trash" : "Archived") +
        " · Restore in Data Management",
    );
  }
  function complete(r: Row) {
    const s = done(r)
      ? "Not started"
      : r.kind === "Lab"
        ? "Completed independently"
        : "Completed";
    const changes = [{ ...r, status: s }];
    const node = t.index.get(r.link);
    if (
      r.kind === "Task" &&
      node &&
      r.type !== "Practice" &&
      !t.children.has(node.id) &&
      !done(node) &&
      !done(r) &&
      !rows.some(
        (x) =>
          x.kind === "Task" && x.id !== r.id && x.link === r.link && !done(x),
      )
    )
      changes.push({ ...node, status: s });
    if (isNode(r) && !done(r))
      changes.push(
        ...rows
          .filter(
            (x) =>
              x.kind === "Task" &&
              x.link === r.id &&
              !done(x) &&
              x.type !== "Practice",
          )
          .map((x) => ({ ...x, status: s })),
      );
    void save(changes);
  }
  function start(r?: Row) {
    edit(r || null);
    show("Timer");
  }
  const ctx: Store = {
    ask,
    rows,
    all,
    p,
    t,
    day,
    plan,
    timer,
    local: !!snap.local,
    browser: !!snap.browser,
    page,
    go,
    save,
    patch,
    open,
    create,
    remove,
    complete,
    start,
    modal: show,
    notify,
  };
  const collapsed = p.sidebar === "Compact";
  const theme = () =>
    patch(p, { theme: p.theme === "Light" ? "Dark" : "Light" });
  return (
    <Context.Provider value={ctx}>
      <div
        className={
          "shell " +
          (collapsed ? "compact " : "") +
          (mobile ? "mobileOpen " : "") +
          p.theme
        }
      >
        {mobile && (
          <button
            aria-label="Dismiss menu"
            className="scrim"
            onClick={() => drawer(false)}
          />
        )}
        <aside>
          <button className="brand plain" onClick={() => go(0)}>
            <ShieldCheck size={29} strokeWidth={2.25} />
            <b>CyberTrack</b>
          </button>
          <nav>
            {nav.map(([heading, ...items]) => (
              <section key={heading}>
                <small>{heading}</small>
                {items.map((name) => {
                  const i = pages.indexOf(name),
                    Icon = icons[i];
                  return (
                    <button
                      className={page === i ? "selected" : ""}
                      key={name}
                      title={name}
                      onClick={() => go(i)}
                    >
                      <Icon />
                      <span>{name}</span>
                      {i === 4 && (
                        <em>
                          {
                            rows.filter(
                              (x) =>
                                x.kind === "Task" && x.due === day && !done(x),
                            ).length
                          }
                        </em>
                      )}
                    </button>
                  );
                })}
              </section>
            ))}
          </nav>
          <button
            className="profile plain"
            onClick={() => show("Personal workspace")}
          >
            <b className="avatar">
              {p.title
                .split(" ")
                .slice(0, 2)
                .map((s) => s[0])
                .join("")
                .toUpperCase()}
            </b>
            <span>
              {p.title}
              <small>Personal workspace</small>
            </span>
            <ChevronsUpDown size={16} />
          </button>
        </aside>
        <div className="workspace">
          <header>
            <button
              className="plain desktop"
              aria-label="Toggle sidebar"
              onClick={() =>
                patch(p, { sidebar: collapsed ? "Expanded" : "Compact" })
              }
            >
              <PanelLeft />
            </button>
            <button
              className="plain phone"
              aria-label="Menu"
              onClick={() => drawer(true)}
            >
              <Menu />
            </button>
            <i className="divider" />
            <span className="crumb">
              Workspace <ChevronRight size={14} />
            </span>
            <strong>{pages[page]}</strong>
            <div className="spacer" />
            {busy && <small>Saving…</small>}
            {timer && (
              <button onClick={() => start()}>
                <Timer />
                <Live r={timer} />
              </button>
            )}
            <button
              className="search"
              onClick={() => show("Search")}
              aria-label="Search"
            >
              <Search />
              <span>Search anything...</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="plain desktop"
              onClick={theme}
              aria-label="Switch theme"
            >
              {p.theme === "Light" ? <Moon /> : <Sun />}
            </button>
            <button
              className="plain bell"
              aria-label="Notifications"
              onClick={() => show("Notifications")}
            >
              <Bell />
              {alerts.length > 0 && p.notifications !== "Off" && !quiet && (
                <i />
              )}
            </button>
            <button className="quick" onClick={() => show("Quick create")}>
              <Plus /> <span>Quick add</span>
            </button>
          </header>
          {offline && (
            <p className="danger">
              {snap.browser
                ? "Offline · Changes save on this device."
                : "Offline · Reconnect to save changes."}
            </p>
          )}
          <main key={page}>
            {page === 0 ? (
              <Overview />
            ) : page <= 3 ? (
              <Tree />
            ) : page === 17 ? (
              <Insights />
            ) : page >= 21 ? (
              <Tools />
            ) : (
              <Modules />
            )}
          </main>
        </div>
        <footer>
          {[0, 3, 4, 8].map((i) => {
            const Icon = icons[i];
            return (
              <button
                key={i}
                className={page === i ? "selected" : ""}
                onClick={() => go(i)}
              >
                <Icon />
                {["Home", "", "", "Tree", "Today", "", "", "", "Notes"][i]}
              </button>
            );
          })}
          <button onClick={() => drawer(true)}>
            <Menu />
            More
          </button>
        </footer>
        {!p.onboarded ? (
          <Editor key={p.id} item={p} initial="Onboarding" />
        ) : (
          detail &&
          !popup && <Editor key={detail.id} item={detail} initial={tab} />
        )}
        {popup === "Timer" ? (
          <Clock item={detail} />
        ) : (
          popup && (
            <Dialog close={() => show("")}>
              <div className="row">
                <h2>{popup}</h2>
                <button
                  className="plain"
                  aria-label="Close"
                  onClick={() => show("")}
                >
                  <X />
                </button>
              </div>
              {popup === "Search" ? (
                <Palette />
              ) : popup === "Personal workspace" ? (
                <div className="stack">
                  <p>{p.title}</p>
                  <button onClick={() => go(21)}>Settings</button>
                  <button onClick={theme}>Switch theme</button>
                  <button onClick={() => go(22)}>Manage data</button>
                </div>
              ) : popup === "Notifications" ? (
                <NotificationCenter device={device} list={list} />
              ) : (
                <div className="grid2">
                  {(
                    [
                      "Task",
                      "Note",
                      "Lab",
                      "Resource",
                      "Category",
                      "Domain",
                      "Subtopic",
                      "Flashcard",
                      "Revision",
                      "Question",
                      "Project",
                      "Job",
                      "Goal",
                      "Session",
                      "Plan",
                    ] as Kind[]
                  ).map((k) => (
                    <button key={k} onClick={() => create(k)}>
                      <Plus />
                      {k}
                    </button>
                  ))}
                </div>
              )}
            </Dialog>
          )
        )}
        {removal && (
          <Dialog
            close={() => {
              if (!busy) askRemoval(null);
            }}
          >
            <h2>
              {removal.key === "deleted" ? "Delete" : "Archive"}{" "}
              {removal.roots.length === 1
                ? "“" + removal.roots[0].title + "”"
                : removal.roots.length + " selected items"}
              ?
            </h2>
            <p>
              {removal.affected.length === 1
                ? "This item"
                : removal.affected.length + " items"}{" "}
              will move to {removal.key === "deleted" ? "trash" : "the archive"}
              . You can restore {removal.affected.length === 1 ? "it" : "them"}{" "}
              in Data Management.
            </p>
            {removal.affected.length > 1 && (
              <details>
                <summary>Review affected items</summary>
                <div className="removal-list">
                  {removal.affected.map((r) => (
                    <div key={r.id} className="line">
                      <span>{r.title}</span>
                      <small>{r.kind}</small>
                    </div>
                  ))}
                </div>
              </details>
            )}
            {removal.affected.some(
              (x) => x.kind === "Session" && x.status === "Active",
            ) && <p>This will stop the running timer.</p>}
            {removalError && (
              <p className="danger" role="alert">
                {removalError}
              </p>
            )}
            <div className="actions confirm-actions">
              <button
                autoFocus
                disabled={busy}
                onClick={() => askRemoval(null)}
              >
                Cancel
              </button>
              <button
                className={
                  removal.key === "deleted" ? "confirm-delete" : "primary"
                }
                disabled={busy}
                onClick={confirmRemoval}
              >
                {removal.key === "deleted" ? "Move to trash" : "Archive"}
              </button>
            </div>
          </Dialog>
        )}
        {actionDialog}
        {toast && (
          <div className="toast" role="alert" onClick={() => notify("")}>
            {toast}
          </div>
        )}
      </div>
    </Context.Provider>
  );
}
export default Main;
function Live({ r }: { r: Row }) {
  const [now, set] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const n = elapsed(r, now);
  return (
    <>
      {Math.floor(n / 60)}:{String(n % 60).padStart(2, "0")}
    </>
  );
}
function Palette() {
  const { p, rows, go, open, start, create, patch, t } = useStore();
  const [q, input] = useState(""),
    [i, index] = useState(0);
  const query = q.trim().toLowerCase();
  const actions: [string, () => void][] = [
    [
      "Resume learning",
      () => open(t.all.find((x) => !done(x)) || t.domains[0]),
    ],
    ["Start study timer", () => start()],
    [
      "Switch theme",
      () => void patch(p, { theme: p.theme === "Dark" ? "Light" : "Dark" }),
    ],
    ...Array.from(new Set([...Object.values(modules), "Topic"] as Kind[])).map(
      (k): [string, () => void] => ["Create " + k, () => create(k)],
    ),
    ...pages.map((s, j): [string, () => void] => [s, () => go(j)]),
  ];
  const recent = (p.recent || "").split("|").filter(Boolean);
  function remember(r: Row) {
    if (query && !query.includes("|"))
      void patch(p, {
        recent: [query, ...recent.filter((x) => x !== query)]
          .slice(0, 5)
          .join("|"),
      });
    open(r);
  }
  const list: [string, () => void, string?, Row?][] = [
    ...(!query
      ? recent.map((s): [string, () => void, string] => [
          s,
          () => input(s),
          "Recent search",
        ])
      : []),
    ...actions.filter((a) => a[0].toLowerCase().includes(query)),
    ...(!query
      ? []
      : rows
          .filter(
            (r) =>
              !["Event", "Version", "Review", "File"].includes(r.kind) &&
              matches(r, query),
          )
          .sort((a, b) => a.kind.localeCompare(b.kind))
          .slice(0, 60)
          .map((r): [string, () => void, string, Row] => [
            r.title,
            () => remember(r),
            r.kind,
            r,
          ])),
  ];
  return (
    <div
      onKeyDown={(e) => {
        if (!(e.target instanceof HTMLInputElement)) return;
        if (e.key === "Enter") {
          e.preventDefault();
          list[i]?.[1]();
        } else if (e.key.startsWith("Arrow")) {
          e.preventDefault();
          const n = Math.max(
            0,
            Math.min(list.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)),
          );
          index(n);
          document
            .getElementById("option" + n)
            ?.scrollIntoView({ block: "nearest" });
        }
      }}
    >
      <input
        autoFocus
        placeholder="Find topics, notes or commands"
        value={q}
        onChange={(e) => {
          input(e.target.value);
          index(0);
        }}
      />
      {list.map(([name, action, k, record], j) => (
        <div
          key={record?.id || j}
          className={"record-pair " + (j === i ? "selected" : "")}
        >
          <button
            className={"line " + (j === i ? "selected" : "")}
            style={{ flex: 1 }}
            id={"option" + j}
            onClick={action}
          >
            <span>
              <Mark title={name} q={q} />
            </span>
            <small>
              {k || "Action"} <ArrowUpRight size={12} />
            </small>
          </button>
          {record && <RecordActions row={record} compact />}
        </div>
      ))}
      {!list.length && <Empty>No matches</Empty>}
    </div>
  );
}
