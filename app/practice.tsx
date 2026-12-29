"use client";
import { useState, useEffect } from "react";
import { Row, make, review, pct } from "@/lib/model";
import { Dialog, useStore } from "./store";
export default function Practice({
  items,
  close,
}: {
  items: Row[];
  close: () => void;
}) {
  const { save, p, day, rows } = useStore(),
    [i, index] = useState(-1),
    [list, queue] = useState(items),
    [count, size] = useState(Math.min(items.length, 10)),
    [limit, time] = useState(0),
    [left, tick] = useState(0),
    [percent, pass] = useState(+items[0].pass || 70),
    [random, shuffle] = useState(true),
    [answer, type] = useState(""),
    [flip, show] = useState(false),
    [results, record] = useState<Row[]>([]);
  const r = list[i],
    quiz = items[0].kind === "Question",
    mock = items[0].kind === "Interview",
    card = items[0].kind === "Flashcard";
  const score = pct(
    results.filter((x) => x.score === "100").length,
    list.length,
  );
  const choices = r?.choices?.split("\n").filter(Boolean) || [];
  function normalize(v: string) {
    return v
      .trim()
      .toLowerCase()
      .split(/[,\n]/)
      .map((s) => s.trim())
      .sort()
      .join("|");
  }
  const correct = !!r && normalize(answer) === normalize(r.answer || "");
  function finish() {
    if (quiz || mock)
      void save([
        make("Attempt", quiz ? "Quiz result" : "Mock interview", {
          date: day,
          score: String(score),
          status: score >= percent ? "Passed" : "Failed",
          body: results
            .map((x) => x.title + " · " + x.status + "\n" + x.body)
            .join("\n\n"),
          type: "Summary",
        }),
      ]);
    close();
  }
  async function next(rating: string) {
    const ok = quiz ? correct : ["Good", "Easy"].includes(rating);
    const x = make(quiz || mock ? "Attempt" : "Review", r.title, {
      link: r.id,
      date: day,
      recall: rating,
      body: answer + "\nReference: " + (r.answer || r.title),
      score: ok ? "100" : "0",
      status: ok ? "Passed" : "Failed",
      type: r.kind,
    });
    const changes = [x];
    if (!quiz)
      changes.push({
        ...review(r, rating, p, day),
        ...(mock
          ? {
              personal: answer,
              confidence: ok ? "4" : "2",
              status: ok ? "Ready" : "Practising",
            }
          : {}),
      });
    const node = rows.find((a) => a.id === r.link);
    if (node && ok)
      changes.push({ ...node, [quiz ? "check6" : "check7"]: "1", last: day });
    if (await save(changes)) {
      record([...results, x]);
      index(i + 1);
      type("");
      show(false);
    }
  }
  useEffect(() => {
    if (i < 0 || !limit) return;
    const id = setInterval(() => tick((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(id);
  }, [i, limit]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!r || quiz || mock) return;
      if (e.key === " ") {
        e.preventDefault();
        show(true);
      }
      if (flip && /^[1-4]$/.test(e.key))
        void next(["Again", "Hard", "Good", "Easy"][+e.key - 1]);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <Dialog close={close}>
      <div className="row">
        <h2>
          {quiz
            ? "Assessment"
            : mock
              ? "Mock interview"
              : card
                ? "Flashcard review"
                : "Revision"}
        </h2>
        <button onClick={close}>Close</button>
      </div>
      {i === -1 ? (
        <>
          <label>
            Items (up to {items.length})
            <input
              type="number"
              min={1}
              max={items.length}
              value={count}
              onChange={(e) => size(+e.target.value)}
            />
          </label>
          {(quiz || mock) && (
            <>
              <label>
                Time limit in minutes (0 for untimed)
                <input
                  type="number"
                  value={limit}
                  onChange={(e) => time(+e.target.value)}
                />
              </label>
              <label>
                Passing score
                <input
                  type="number"
                  value={percent}
                  onChange={(e) => pass(+e.target.value)}
                />
              </label>
            </>
          )}
          <label className="line">
            <input
              type="checkbox"
              checked={random}
              onChange={() => shuffle(!random)}
            />
            Shuffle
          </label>
          <button
            disabled={
              count < 1 ||
              count > items.length ||
              percent < 0 ||
              percent > 100 ||
              limit < 0
            }
            onClick={() => {
              queue(
                (random
                  ? items.slice().sort(() => Math.random() - 0.5)
                  : items
                ).slice(0, count),
              );
              index(0);
              tick(limit * 60);
            }}
          >
            Begin
          </button>
        </>
      ) : !r || (limit > 0 && !left) ? (
        <>
          <h2>
            {score}%{" "}
            {quiz || mock
              ? score >= percent
                ? "· Passed"
                : "· Below target"
              : "· Good or easy"}
          </h2>
          {results.map((x) => (
            <p key={x.id}>
              {x.title} · {x.recall || x.status}
            </p>
          ))}
          <button onClick={finish}>Finish</button>
        </>
      ) : (
        <>
          <small>
            {i + 1} / {list.length} {limit > 0 && " · " + left + "s remaining"}
          </small>
          <h2>{r.title}</h2>
          {!flip && quiz && choices.length ? (
            choices.map((x, j) => (
              <button
                key={j}
                className={answer.split("\n").includes(x) ? "selected" : ""}
                onClick={() =>
                  type(
                    ["Multiple select", "Practical checklist"].includes(r.type)
                      ? answer.split("\n").includes(x)
                        ? answer
                            .split("\n")
                            .filter((a) => a !== x)
                            .join("\n")
                        : [answer, x].filter(Boolean).join("\n")
                      : x,
                  )
                }
              >
                {x}
              </button>
            ))
          ) : !flip && (quiz || mock) ? (
            <textarea value={answer} onChange={(e) => type(e.target.value)} />
          ) : null}
          {!flip ? (
            <button onClick={() => show(true)}>
              {quiz ? "Check answer" : "Reveal"}
            </button>
          ) : (
            <>
              {quiz && (
                <h3 className={correct ? "success" : "danger"}>
                  {correct ? "Correct" : "Review this answer"}
                </h3>
              )}
              <pre>
                {r.answer ||
                  rows.find((x) => x.id === r.link)?.objective ||
                  r.notes ||
                  "Explain the topic in your own words."}
              </pre>
              <p>{r.explanation}</p>
              {quiz ? (
                <button onClick={() => next("")}>Next</button>
              ) : (
                <div className="actions">
                  {["Again", "Hard", "Good", "Easy"].map((s, n) => (
                    <button key={s} onClick={() => next(s)}>
                      {n + 1} · {s}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </Dialog>
  );
}
