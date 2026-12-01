import { useState } from "react";
import { PlusIcon } from "../../components/Icons";

/**
 * [ Project v ] [ What did you work on? ........ ] [+]
 * Enter adds, Esc clears (then leaves the field). Focus stays in the input for rapid entry.
 */
export default function QuickAdd({ projects, projectId, onProjectChange, onSubmit, busy, inputRef }) {
  const [text, setText] = useState("");

  async function submit(e) {
    e.preventDefault();
    const description = text.trim();
    if (!description || !projectId || busy) return;
    const ok = await onSubmit(description);
    if (ok) setText("");
    inputRef.current?.focus();
  }

  function onKeyDown(e) {
    if (e.key !== "Escape") return;
    if (text) setText("");
    else e.currentTarget.blur();
  }

  return (
    <form className="quick-add" onSubmit={submit}>
      <select
        aria-label="Project"
        value={projectId}
        onChange={(e) => onProjectChange(e.target.value)}
        required
      >
        {projects.map((p) => (
          <option key={p.id} value={p.id}>{p.name}{p.isPersonalProject ? " (personal)" : ""}</option>
        ))}
      </select>

      <input
        ref={inputRef}
        type="text"
        aria-label="What did you work on?"
        placeholder="What did you work on?"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        maxLength={1000}
        autoComplete="off"
      />

      <button
        type="submit"
        className="icon-btn primary"
        aria-label="Add task"
        title="Add task (Enter)"
        disabled={busy || !projectId || !text.trim()}
      >
        <PlusIcon />
      </button>
    </form>
  );
}
