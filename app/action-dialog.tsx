"use client";

import { useId, useRef, useState } from "react";
import {
  CalendarClock,
  Check,
  CircleAlert,
  Globe,
  Link2,
  Link2Off,
  X,
} from "lucide-react";

type Options = {
  title: string;
  description: string;
  action: string;
  danger?: boolean;
  cancel?: string;
} & (
  | { kind?: "confirm" }
  | { kind: "link"; href: string; text: string }
  | { kind: "date"; date: string }
  | { kind: "reset" }
);

type Answer = { value: string; text: string; unlink?: boolean } | null;
export type Ask = (options: Options) => Promise<Answer>;
type Request = { options: Options; resolve: (answer: Answer) => void };

export function useActionDialog() {
  const [request, setRequest] = useState<Request | null>(null);
  const ask: Ask = (options) =>
    new Promise((resolve) => setRequest({ options, resolve }));
  return {
    ask,
    actionDialog: request && (
      <ActionDialog
        options={request.options}
        finish={(answer) => {
          setRequest(null);
          request.resolve(answer);
        }}
      />
    ),
  };
}

function ActionDialog({
  options,
  finish,
}: {
  options: Options;
  finish: Request["resolve"];
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const link = options.kind === "link" ? options : null;
  const date = options.kind === "date";
  const reset = options.kind === "reset";
  const danger = options.danger || reset;
  const Icon = link
    ? Link2
    : date
      ? CalendarClock
      : danger
        ? CircleAlert
        : Check;
  const [text, setText] = useState(link?.text || "");
  const [value, setValue] = useState(
    options.kind === "date" ? options.date : link?.href || "",
  );
  const [error, setError] = useState("");
  const field = useRef<HTMLInputElement>(null);

  function close(answer: Answer = null) {
    dialog.current?.close();
    finish(answer);
  }
  function submit() {
    const url = value.trim();
    let message = "";
    if (
      link &&
      (!/^https:\/\/[^\s/]/i.test(url) || !URL.canParse(url) || /\s/.test(url))
    )
      message = "Enter a valid address starting with https://";
    if (date && !value) message = "Choose a date for this task.";
    if (reset && value !== "RESET") message = "Type RESET exactly to continue.";
    if (message) {
      setError(message);
      field.current?.focus();
      return;
    }
    close({ value: url, text: text.trim() });
  }
  return (
    <dialog
      className="action-dialog"
      aria-labelledby={id}
      aria-describedby={id + "-description"}
      ref={(element) => {
        dialog.current = element;
        if (element && !element.open) {
          element.showModal();
          element.querySelector<HTMLElement>("[data-initial]")?.focus();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="action-content">
          <div className="action-heading">
            <span
              className={danger ? "action-symbol warning" : "action-symbol"}
            >
              <Icon size={20} />
            </span>
            <h2 id={id}>{options.title}</h2>
            <button
              type="button"
              className="plain"
              aria-label="Close dialog"
              onClick={() => close()}
            >
              <X size={18} />
            </button>
          </div>
          <p id={id + "-description"}>{options.description}</p>
          {(link || date || reset) && (
            <div className="action-fields">
              <label>
                {link
                  ? "Link address"
                  : date
                    ? "Due date"
                    : "Type RESET to confirm"}
                <span className={link ? "url-field" : ""}>
                  {link && <Globe aria-hidden size={16} />}
                  <input
                    ref={field}
                    data-initial
                    type={link ? "url" : date ? "date" : "text"}
                    placeholder={
                      link ? "https://example.com" : reset ? "RESET" : undefined
                    }
                    spellCheck={false}
                    autoComplete="off"
                    value={value}
                    onChange={(e) => {
                      setValue(e.target.value);
                      setError("");
                    }}
                    aria-invalid={!!error}
                    aria-describedby={error ? id + "-error" : undefined}
                  />
                </span>
              </label>
              {error && (
                <p className="danger" id={id + "-error"} role="alert">
                  {error}
                </p>
              )}
              {link && (
                <label>
                  <span>
                    Display text <span className="subtle">Optional</span>
                  </span>
                  <input
                    placeholder="Use the link address"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                  />
                </label>
              )}
            </div>
          )}
        </div>
        <div className="action-footer">
          {link?.href && (
            <button
              className="plain danger unlink"
              type="button"
              onClick={() => close({ value: "", text: "", unlink: true })}
            >
              <Link2Off size={15} />
              Remove link
            </button>
          )}
          <button
            type="button"
            data-initial={danger ? true : undefined}
            onClick={() => close()}
          >
            {options.cancel || "Cancel"}
          </button>
          <button
            className={danger ? "confirm-delete" : "primary"}
            type="submit"
            data-initial={!danger ? true : undefined}
          >
            {link && <Link2 size={16} />}
            {options.action}
          </button>
        </div>
      </form>
    </dialog>
  );
}
