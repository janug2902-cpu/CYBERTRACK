"use client";
import { useState, useEffect } from "react";
import { Row, make, elapsed } from "@/lib/model";
import { Dialog, useStore } from "./store";
export default function Clock({ item }: { item: Row | null }) {
  const { timer, p, save, patch, open, day, rows } = useStore(),
    [type, set] = useState("Stopwatch"),
    [mins, length] = useState(p.focus),
    [link, choose] = useState(item?.id || ""),
    [now, tick] = useState(Date.now()),
    [notes, text] = useState(timer?.notes || "");
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const limit = timer ? +timer.limit : type === "Stopwatch" ? 0 : +mins * 60;
  const seconds = timer ? elapsed(timer, now) : 0,
    n = limit ? Math.max(0, limit - seconds) : seconds;
  const label =
    timer?.title || rows.find((x) => x.id === link)?.title || "Study session";
  async function stop() {
    if (!timer) return;
    const actual = limit ? Math.min(limit, elapsed(timer)) : elapsed(timer);
    await patch(timer, {
      minutes: String(Math.round(actual / 0.6) / 100),
      notes,
      seconds: String(actual),
      running: "",
      ended: new Date().toISOString(),
      status: "Completed",
    });
  }
  return (
    <Dialog close={() => open(null)}>
      <div className="row">
        <h2>Study timer</h2>
        <button
          onClick={async () => {
            if (timer && notes !== timer.notes) await patch(timer, { notes });
            open(null);
          }}
        >
          Close
        </button>
      </div>
      {!timer ? (
        <>
          <label>
            Study item
            <select value={link} onChange={(e) => choose(e.target.value)}>
              <option value="">Independent study</option>
              {rows
                .filter((x) =>
                  [
                    "Task",
                    "Topic",
                    "Domain",
                    "Subtopic",
                    "Lab",
                    "Resource",
                    "Project",
                  ].includes(x.kind),
                )
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
            </select>
          </label>
          <div className="actions">
            {[
              "Stopwatch",
              "Countdown",
              "Pomodoro",
              "Short break",
              "Long break",
            ].map((x) => (
              <button
                className={x === type ? "selected" : ""}
                key={x}
                onClick={() => {
                  set(x);
                  length(
                    x === "Short break"
                      ? p.shortBreak
                      : x === "Long break"
                        ? p.longBreak
                        : p.focus,
                  );
                }}
              >
                {x}
              </button>
            ))}
          </div>
          {type !== "Stopwatch" && (
            <label>
              Duration in minutes
              <input
                type="number"
                min="1"
                value={mins}
                onChange={(e) => length(e.target.value)}
              />
            </label>
          )}
        </>
      ) : (
        <p>
          {label} · {timer.type}
        </p>
      )}
      <strong style={{ fontSize: 54, textAlign: "center" }}>
        {[Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
          .map((x) => String(Math.floor(x)).padStart(2, "0"))
          .join(":")}
      </strong>
      {limit > 0 && n === 0 && <p>Session complete. Save to finish.</p>}
      <label>
        Session notes
        <textarea value={notes} onChange={(e) => text(e.target.value)} />
      </label>
      {timer ? (
        <div className="actions">
          <button
            onClick={() =>
              patch(timer, {
                running: timer.running ? "" : String(Date.now()),
                seconds: String(elapsed(timer)),
                notes,
                pauses:
                  (timer.pauses || "") +
                  " " +
                  (timer.running ? "Paused " : "Resumed ") +
                  new Date().toISOString(),
              })
            }
          >
            {timer.running ? "Pause" : "Resume"}
          </button>
          <button className="primary" onClick={stop}>
            Stop & save
          </button>
        </div>
      ) : (
        <button
          className="primary"
          disabled={type !== "Stopwatch" && !(+mins > 0)}
          onClick={() =>
            save([
              make("Session", label, {
                link,
                notes,
                date: day,
                type,
                status: "Active",
                seconds: "0",
                running: String(Date.now()),
                limit: String(limit),
              }),
            ])
          }
        >
          Start timer
        </button>
      )}
    </Dialog>
  );
}
