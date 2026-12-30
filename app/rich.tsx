"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import { Link2 } from "lucide-react";
import { useStore } from "./store";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { TableKit } from "@tiptap/extension-table";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { useState } from "react";
import { templates, template } from "@/lib/fields";
export default function Rich({
  body,
  change,
}: {
  body: string;
  change: (s: string) => void;
}) {
  const [raw, set] = useState(false);
  const { ask, notify } = useStore();
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, protocols: ["https", "http"] },
      }),
      TaskItem,
      TaskList,
      TableKit,
      Markdown,
    ],
    content: body,
    contentType: "markdown",
    onUpdate: ({ editor }) => change(editor.getMarkdown()),
  });
  if (!editor) return <div className="skeleton" />;
  async function editLink() {
    if (!editor) return;
    const href = editor.getAttributes("link").href || "";
    if (href) editor.commands.extendMarkRange("link");
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, " ");
    const answer = await ask({
      kind: "link",
      href,
      text,
      title: href ? "Edit link" : "Insert link",
      description: "Use an HTTPS address to link to a resource in your note.",
      action: href ? "Save link" : "Insert link",
    });
    if (editor.isDestroyed) return;
    const chain = editor.chain().focus().setTextSelection({ from, to });
    if (!answer) {
      chain.run();
      return;
    }
    if (answer.unlink) {
      chain.unsetLink().run();
      return;
    }
    const attrs = { href: answer.value };
    const applied =
      text && answer.text === text
        ? chain.setLink(attrs).run()
        : chain
            .insertContent({
              type: "text",
              text: answer.text || answer.value,
              marks: [{ type: "link", attrs }],
            })
            .run();
    if (!applied) notify("Select text outside a code block to add a link.");
  }
  function replace(s: string) {
    editor!.commands.setContent(s, { contentType: "markdown" });
    change(s);
  }
  return (
    <div className="stack">
      <div className="actions">
        <select
          value=""
          aria-label="Note template"
          onChange={(e) => replace(body + "\n" + template(e.target.value))}
        >
          <option value="">Insert template</option>
          {Object.keys(templates).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button
          onClick={() => {
            if (raw) replace(body);
            set(!raw);
          }}
        >
          {raw ? "Rich text" : "Markdown"}
        </button>
        {!raw && (
          <>
            <button onClick={() => editor.chain().focus().toggleBold().run()}>
              Bold
            </button>
            <button
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
            >
              Heading
            </button>
            <button
              onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              Code
            </button>
            <button
              onClick={() => editor.chain().focus().toggleTaskList().run()}
            >
              Checklist
            </button>
            <button
              onClick={() =>
                editor.chain().focus().insertTable({ rows: 3, cols: 3 }).run()
              }
            >
              Table
            </button>
            <button onClick={editLink} aria-haspopup="dialog">
              <Link2 size={15} /> Link
            </button>
          </>
        )}
      </div>
      {raw ? (
        <textarea
          rows={14}
          value={body}
          onChange={(e) => change(e.target.value)}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}
